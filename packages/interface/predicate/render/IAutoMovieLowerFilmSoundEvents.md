# src/render/IAutoMovieLowerFilmSoundEvents.ts#IAutoMovieLowerFilmSoundEvents.IProps

## @evidence contracts/development/common.md#meaningful-documentation

The props name the film, its discrete frame clock, the playback placements and their shot evidence. The total frame count is the exclusive end of the rendered result.

## @evidence contracts/development/design.md#principled-representation

The engine admits a positive frame rate and a nonnegative safe-integer frame count. Playback entries carry the film-to-shot mapping and the shot lookup supplies authored samples.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The same playback entries used by the picture supply the sound clock. The engine owns frame placement and the caller supplies only the film and its shots.
