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

  /**
   * What an `emission` is while its channels are at 0, such as 0 for a head lamp or a
   * heating coil that starts switched off. Absent, 1, the stated brightness. All entries
   * on one emission share it. The other outputs rest at what the model states of them.
   *
   * @minimum 0
   */
  rest?: number;

  /** What it moves. */
  to:
    | IAutoMovieModelOutputMorph
    | IAutoMovieModelOutputMaterial
    | IAutoMovieModelOutputLight
    | IAutoMovieModelOutputScale
    | IAutoMovieModelOutputFill
    | IAutoMovieModelOutputStream;
}

export namespace IAutoMovieModelOutput {
  /**
   * An output as authored on a model declaration, where a `fill` may state its
   * resting level either by volume `share` or by `depth` above the room's bottom.
   * The compiled model always publishes the resolved volume `share`.
   */
  export interface IDeclared extends Omit<IAutoMovieModelOutput, "to"> {
    /** What it moves. */
    to: IAutoMovieModelOutput["to"] | IAutoMovieModelOutputFill.IByDepth;
  }
}
