import type {
  IAutoMovieJointSpherical,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** A ball joint of a model at rest. */
export interface IModelBall {
  /** The joint's id. */
  readonly id: string;

  /** Its frame in the model, `+Y` along the bone it turns. */
  readonly frame: IAutoMovieRigidTransform;

  /** Its axes in that frame and its limit. */
  readonly joint: IAutoMovieJointSpherical;

  /** The published parts it carries. */
  readonly parts: readonly string[];
}
