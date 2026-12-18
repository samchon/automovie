import type { IAutoMovieRigidTransform } from "../../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieMotionMovement } from "./IAutoMovieMotionMovement";

/** A root that keeps its place in the world or on another moving entity. */
export interface IAutoMovieMotionCoursePlacement {
  /** The kept placement. */
  readonly type: "placement";

  /** The root's frame, in the world or on the carrier. */
  readonly placement: IAutoMovieRigidTransform;

  /** The movement whose last body carries the frame; the world when absent. */
  readonly carrier?: IAutoMovieMotionMovement;
}
