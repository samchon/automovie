import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";

/** A stated release velocity. */
export interface IAutoMovieMotionHumanCustodyAimVelocity {
  /** The variant. */
  type: "velocity";
  /** The velocity at release, world metres per second. */
  velocity: IAutoMovieVector3;
}
