import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";

/**
 * A frame at one target's origin with its +Y aimed at another's origin and
 * its roll fixed by a third's +Z, read at the same second: a ring's seat
 * aimed along the finger it slides onto.
 *
 * @todo Not implemented: reading it throws until its body lands.
 */
export interface IAutoMovieMotionFrameTargetAimed {
  /** The variant. */
  type: "aimed";

  /** The target whose origin is the frame's. */
  at: IAutoMovieMotionFrameTarget;

  /** The target whose origin +Y points toward. */
  toward: IAutoMovieMotionFrameTarget;

  /** The target whose +Z, made square to +Y, is the frame's +Z. */
  roll: IAutoMovieMotionFrameTarget;
}
