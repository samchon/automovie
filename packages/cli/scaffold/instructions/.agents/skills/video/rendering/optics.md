# Direct film optics

## Camera response

<!-- @reference `IAutoMovieFilmOptics` and `AutoMovieToneMapping` in `@automovie/interface` own the response inputs and limits. -->

Set exposure, white balance and tone curve in the film's `optics` by the metering rule in [project context](../../production/project-context.md#what-to-record). Film shading and a scene medium require optics. Add glare and ASC CDL grade when the look requires them. Fit the glare's kernels to the lens's measured point-spread function, or adopt `AutoMovieGeometryFilmGlareKernels` from `@automovie/geometry` as a starting look. Inspect beauty for effects the metering leaves out, such as sky images or occlusion.

## Focus and motion blur

<!-- @reference `IAutoMovieCompilerFilm.inspect` grades `focus` on the target. `AutoMovieRenderDrawFilm.IBeauty.sample` and `AutoMovieRenderDrawFilm.accumulateSamples` in `@automovie/render` hold each placed layer's optics through its shutter samples. -->

For depth of field, set `fNumber` and `focus` on the frame action, and grade `focus` on the target over the shot with the compiler's film `inspect` on the shot's frame grid. World-space marks stay fixed, so time the marks or widen depth of field for moving subjects.

Set `shutter` for motion blur and `samples` for shutter or lens blur. Check consecutive beauty frames for focus and blur around fast moves and cuts.

### Pan speed

Measure a fast pan in frame widths per second. Adjust [RED's starting point](https://www.reddigitalcinema.com/red-101/camera-panning-speed) of one frame width in seven seconds at 24 fps and 180° to the shot's cadence and shutter. If judder obscures the shot in continuous playback, adjust the path, edit or shutter.
