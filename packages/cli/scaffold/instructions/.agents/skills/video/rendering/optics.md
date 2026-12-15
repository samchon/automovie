# Direct film optics

## Camera response

<!-- @reference `IAutoMovieFilmOptics`, `AutoMovieToneMapping` and `AutoMovieCoreExposure` own the response inputs and limits. -->

Set exposure, white balance and tone curve in the [film](../../development/source-layout.md#source)'s `optics`. Add glare and ASC CDL grade when the look requires them. Without optics the renderer uses its own response. Film shading and a scene medium require optics.

Follow the [metering rule](../../production/project-context.md#finishing-approach). Meter the key subject with `AutoMovieCoreExposure.meterAutoMovieIlluminance`. Use `autoMovieIncidentEv100` when direct light gives a positive lux reading. Inspect beauty for unmetered effects such as sky images or occlusion.

Group cuts by screenplay scene for `checkAutoMovieExposureContinuity`. Set `change: true` only for a scripted exposure cue. Review diagnostics and record the reason for each deliberate change retained.

## Focus and motion blur

<!-- @reference `AutoMovieCoreCamera.resolveAutoMovieLensAt` defines the focus marks. `AutoMovieRenderDrawFilm.IBeauty.sample` and `AutoMovieRenderDrawFilm.accumulateSamples` in `@automovie/render` hold each placed layer's optics through its shutter samples. -->

For depth of field, set `fNumber` and `focus` on the frame action. Resolve `optics.lens` with `AutoMovieCoreCamera.resolveAutoMovieLensAt` using shot-local `time` and the camera's world position and forward axis at that instant. World-space marks stay fixed. For moving subjects, time the marks or widen depth of field.

Set `shutter` for motion blur and `samples` for shutter or lens blur. Resolve each contributing shot's optics per output frame. The renderer holds them while sampling scene and camera. Check consecutive beauty frames for focus and blur around fast moves and cuts.

### Pan speed

Measure a fast pan in frame widths per second. Adjust [RED's starting point](https://www.reddigitalcinema.com/red-101/camera-panning-speed) of one frame width in seven seconds at 24 fps and 180° to the shot's cadence and shutter. Judge judder in continuous playback. If it obscures the shot, adjust the path, edit or shutter.
