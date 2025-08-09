document.addEventListener('DOMContentLoaded', function () {

    const canvas = new fabric.Canvas('twibbon-canvas', {
        backgroundColor: '#f3f4f6',
        selection: false
    });

    let frameImg = null;
    let photoImg = null;
    let originalFrameDimensions = { width: 0, height: 0 };

    document.getElementById("version-select").addEventListener("change", function() {
        window.location.href = this.value;
    });    

    function setCanvasSize() {
        const container = document.querySelector('.container');
        const maxWidth = Math.min(800, container.clientWidth - 40);
        canvas.setDimensions({ width: maxWidth, height: maxWidth });
        canvas.renderAll();
    }

    setCanvasSize();
    window.addEventListener('resize', setCanvasSize);

    // Upload Frame
    document.getElementById('frame-upload').addEventListener('change', function (e) {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();

        reader.onload = function (event) {
            const img = new Image();
            img.src = event.target.result;
            img.onload = function () {
                originalFrameDimensions.width = img.width;
                originalFrameDimensions.height = img.height;

                fabric.Image.fromURL(event.target.result, function (fabricImg) {
                    if (frameImg) canvas.remove(frameImg);
                    frameImg = fabricImg;
                    frameImg.set({ selectable: false, evented: false });

                    const scale = Math.min(canvas.width / frameImg.width, canvas.height / frameImg.height);
                    frameImg.scale(scale);
                    frameImg.set({
                        left: (canvas.width - frameImg.getScaledWidth()) / 2,
                        top: (canvas.height - frameImg.getScaledHeight()) / 2
                    });

                    canvas.add(frameImg);
                    canvas.bringToFront(frameImg);
                    document.getElementById('frame-preview').textContent = file.name;
                });
            };
        };
        reader.readAsDataURL(file);
    });

    // Upload Photo
    document.getElementById('photo-upload').addEventListener('change', function (e) {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();

        reader.onload = function (event) {
            fabric.Image.fromURL(event.target.result, function (img) {
                if (photoImg) canvas.remove(photoImg);
                photoImg = img;
                photoImg.set({
                    originX: 'center',
                    originY: 'center',
                    left: canvas.width / 2,
                    top: canvas.height / 2,
                    cornerColor: 'rgba(59, 130, 246, 0.8)',
                    cornerSize: 12,
                    transparentCorners: false,
                    borderColor: 'rgba(59, 130, 246, 0.8)',
                    hasControls: true,
                    hasBorders: true
                });

                const bounds = frameImg
                    ? { w: frameImg.getScaledWidth() * 0.8, h: frameImg.getScaledHeight() * 0.8 }
                    : { w: canvas.width * 0.8, h: canvas.height * 0.8 };

                const scale = Math.min(bounds.w / photoImg.width, bounds.h / photoImg.height);
                photoImg.scale(scale);

                canvas.add(photoImg);
                canvas.sendToBack(photoImg);
                document.getElementById('photo-preview').textContent = file.name;

                updateControls(scale, 0, 1);
            });
        };
        reader.readAsDataURL(file);
    });

    // Update sliders
    function updateControls(zoom, rotate, opacity) {
        document.getElementById('zoom-control').value = zoom;
        document.getElementById('zoom-value').textContent = Math.round(zoom * 100);
        document.getElementById('rotate-control').value = rotate;
        document.getElementById('rotate-value').textContent = rotate;
        document.getElementById('opacity-control').value = opacity;
        document.getElementById('opacity-value').textContent = Math.round(opacity * 100);
    }

    // Slider listeners
    document.getElementById('zoom-control').addEventListener('input', function (e) {
        if (!photoImg) return;
        const scale = parseFloat(e.target.value);
        photoImg.scale(scale);
        document.getElementById('zoom-value').textContent = Math.round(scale * 100);
        canvas.renderAll();
    });

    document.getElementById('rotate-control').addEventListener('input', function (e) {
        if (!photoImg) return;
        const angle = parseInt(e.target.value);
        photoImg.rotate(angle);
        document.getElementById('rotate-value').textContent = angle;
        canvas.renderAll();
    });

    document.getElementById('opacity-control').addEventListener('input', function (e) {
        if (!photoImg) return;
        const opacity = parseFloat(e.target.value);
        photoImg.set({ opacity: opacity });
        document.getElementById('opacity-value').textContent = Math.round(opacity * 100);
        canvas.renderAll();
    });

    // Reset
    document.getElementById('reset-btn').addEventListener('click', function () {
        if (!photoImg) return;
        const bounds = frameImg
            ? { w: frameImg.getScaledWidth() * 0.8, h: frameImg.getScaledHeight() * 0.8 }
            : { w: canvas.width * 0.8, h: canvas.height * 0.8 };

        const scale = Math.min(bounds.w / photoImg.width, bounds.h / photoImg.height);
        photoImg.set({
            left: canvas.width / 2,
            top: canvas.height / 2,
            scaleX: scale,
            scaleY: scale,
            angle: 0,
            opacity: 1
        });

        updateControls(scale, 0, 1);
        canvas.renderAll();
    });

    // Sinkronisasi slider jika user edit manual
    canvas.on('object:modified', function (e) {
        if (e.target === photoImg) {
            updateControls(photoImg.scaleX, Math.round(photoImg.angle), photoImg.opacity);
        }
        if (frameImg) canvas.bringToFront(frameImg);
    });

    // Download
    document.getElementById('download-btn').addEventListener('click', function () {
        if (!frameImg || !photoImg) {
            alert('Upload frame dan foto terlebih dahulu!');
            return;
        }

        const tempCanvas = new fabric.StaticCanvas(null, {
            width: originalFrameDimensions.width,
            height: originalFrameDimensions.height
        });

        const ratio = originalFrameDimensions.width / frameImg.getScaledWidth();

        const exportPhoto = fabric.util.object.clone(photoImg);
        exportPhoto.set({
            scaleX: photoImg.scaleX * ratio,
            scaleY: photoImg.scaleY * ratio,
            left: (photoImg.left - frameImg.left) * ratio,
            top: (photoImg.top - frameImg.top) * ratio,
            originX: 'center',
            originY: 'center'
        });

        fabric.Image.fromURL(photoImg.getSrc(), function (origPhoto) {
            origPhoto.set(exportPhoto.toObject());
            tempCanvas.add(origPhoto);

            fabric.Image.fromURL(frameImg.getSrc(), function (originalFrame) {
                tempCanvas.add(originalFrame);
                const link = document.createElement('a');
                link.download = 'twibbon.png';
                link.href = tempCanvas.toDataURL({ format: 'png', quality: 1 });
                link.click();
            });
        });
    });
});
