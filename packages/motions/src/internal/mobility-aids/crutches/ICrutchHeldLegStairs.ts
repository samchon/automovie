import type { IAutoMovieVector3 } from "@automovie/interface";
import type { ICrutchHeldLegStep } from "./ICrutchHeldLegStep";

/**
 * A flight's profile in the vertical plane of its climb.
 */
export interface ICrutchHeldLegStairs {
  /**
   * Where its distances ahead are measured from, world metres.
   */
  origin: IAutoMovieVector3;

  /**
   * The climb's horizontal direction, a unit vector.
   */
  forward: IAutoMovieVector3;

  /**
   * Its levels, nearest first.
   */
  steps: readonly ICrutchHeldLegStep[];
}
