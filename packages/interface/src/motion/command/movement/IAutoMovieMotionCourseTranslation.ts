import type { IAutoMovieRigidTransform } from "../../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";

/** A rigid root translating at constant world velocity with fixed rotation. */
export interface IAutoMovieMotionCourseTranslation {
  /** The constant-velocity translation. */
  readonly type: "translation";

  /** The root's world frame at film second zero. Its rotation stays fixed. */
  readonly frame: IAutoMovieRigidTransform;

  /** Constant world velocity, metres per second. */
  readonly velocity: IAutoMovieVector3;
}
