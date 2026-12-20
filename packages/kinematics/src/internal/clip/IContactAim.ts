import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Where a contact wants its limb at one second. */
export interface IContactAim {
  /** The support's world frame. */
  support: IAutoMovieRigidTransform;

  /** The touching point's place in the support's frame. */
  local: IAutoMovieVector3;

  /** The foot's or hand's world frame that puts the point there. */
  effector: IAutoMovieRigidTransform;
}
