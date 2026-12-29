# Direct film optics

## Camera response

<!-- @reference `IAutoMovieFilmOptics` and `AutoMovieToneMapping` in `@automovie/interface` own the response inputs and limits. -->

Film shading requires `optics`. Set exposure, white balance and tone curve there using the metering rule in [project context](../../production/project-context.md#what-to-record). Add glare and ASC CDL grade when the look requires them.

Judge exposure in the beauty pass because metering omits effects such as sky images and occlusion.

## Focus and motion blur

<!-- @reference `IAutoMovieCompilerFilm.inspect` grades `focus` on the target. `AutoMovieRenderDrawFilm.IBeauty.sample` and `AutoMovieRenderDrawFilm.accumulateSamples` in `@automovie/render` hold each placed layer's optics through its shutter samples. -->

For depth of field, set `fNumber` and `focus` on the frame action. Use the compiler's film `inspect` to grade target `focus` across the shot's frame grid. World-space marks stay fixed, so time the marks or widen depth of field for moving subjects.

Set `shutter` for motion blur and `samples` for shutter or lens blur. Check consecutive beauty frames for focus and blur around fast moves and cuts.

For fast pans, start with [RED's guideline](https://www.reddigitalcinema.com/red-101/camera-panning-speed) of one frame width in seven seconds at 24 fps with a 180° shutter. Adjust for cadence and shutter. If judder hides the shot in continuous playback, adjust the path, edit or shutter.
