import type { IAutoMovieMotionLinearSpeedBound } from "../../motion/trajectory/IAutoMovieMotionLinearSpeedBound";
import type { IAutoMovieRigidTransform } from "./IAutoMovieRigidTransform";

/** The actual parent pose law and its continuous material travel certificate. */
export interface IAutoMovieResolveContactEventsRigidPath {
  /** Discriminates a rigid path. */
  readonly type: "rigid";

  /** Material speed bounds over adjacent spans that cover the law. */
  readonly speed: readonly IAutoMovieMotionLinearSpeedBound[];
  /** Read the immutable law at covered seconds, including endpoints. */
  at(t: number): IAutoMovieRigidTransform;
}
