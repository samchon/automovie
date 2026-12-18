import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** A published part a skin follows, at rest in the model. */
export interface IModelSkinJoint {
  /** The published id. */
  readonly id: string;

  /** Its frame. */
  readonly frame: IAutoMovieRigidTransform;
}
