import type { IAutoMovieMotionLinearSpeedBound } from "../motion/IAutoMovieMotionLinearSpeedBound";
import type { IAutoMovieRigidTransform } from "./IAutoMovieRigidTransform";

/** The actual parent pose law and its continuous material travel certificate. */
export interface IAutoMovieResolveContactEventsRigidPath {
  readonly type: "rigid";
  readonly speed: readonly IAutoMovieMotionLinearSpeedBound[];
  /** Read the immutable law at covered seconds, including endpoints. */
  at(t: number): IAutoMovieRigidTransform;
}
