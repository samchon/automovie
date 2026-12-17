import type { IAutoMovieRandom } from "@automovie/interface";

/** What shapes a display. */
export interface IAffectShape {
  /** Its length, seconds. */
  readonly length: number;

  /** The scale of its angles. */
  readonly amplitude: number;

  /** Its draws. */
  readonly random: IAutoMovieRandom;
}
