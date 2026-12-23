import type { IAutoMovieMotionInterval } from "../../motion/schedule/IAutoMovieMotionInterval";

/** The root moves along its own curves in the world. */
export interface IAutoMovieStagedPlacementFree {
  /** The variant. */
  readonly type: "free";

  /** Seconds. */
  readonly interval: IAutoMovieMotionInterval;

  /** Number of the curve of the root's place. */
  readonly place: number;

  /** Number of the curve of the root's attitude. */
  readonly attitude: number;
}
