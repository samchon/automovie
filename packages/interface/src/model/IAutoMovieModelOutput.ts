import type { IAutoMovieModelOutputFill } from "./IAutoMovieModelOutputFill";
import type { IAutoMovieModelOutputLight } from "./IAutoMovieModelOutputLight";
import type { IAutoMovieModelOutputMaterial } from "./IAutoMovieModelOutputMaterial";
import type { IAutoMovieModelOutputMorph } from "./IAutoMovieModelOutputMorph";
import type { IAutoMovieModelOutputScale } from "./IAutoMovieModelOutputScale";
import type { IAutoMovieModelOutputStream } from "./IAutoMovieModelOutputStream";

/**
 * What one channel of a rig moves in the picture of its model.
 *
 * Each entry adds its channel's value times `factor` to what the output is at rest, so
 * several channels on one output add up. A channel may have several entries. One that has
 * none moves the morph targets of its own name.
 */
export interface IAutoMovieModelOutput {
  /** Id of the channel. */
  channel: string;

  /** Units of the output for a unit of the channel. */
  factor: number;

  /** What it moves. */
  to:
    | IAutoMovieModelOutputMorph
    | IAutoMovieModelOutputMaterial
    | IAutoMovieModelOutputLight
    | IAutoMovieModelOutputScale
    | IAutoMovieModelOutputFill
    | IAutoMovieModelOutputStream;
}
