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

  /**
   * Number of the curve that is added to the root's place where it leaves its
   * base, or -1. Its axes are those of `place`.
   */
  readonly placeCorrection: number;

  /**
   * Number of the curve of the turn that is applied before `attitude`, in the
   * root's own axes, where the root leaves its base, or -1.
   */
  readonly attitudeCorrection: number;
}
