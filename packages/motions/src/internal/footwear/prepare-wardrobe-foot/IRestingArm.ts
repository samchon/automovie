import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The grip and swivel anchor observed on the same displayed entry pose. */
export interface IRestingArm {
  grip: IAutoMovieRigidTransform;
  elbow: IAutoMovieVector3;
}
