import type {
  IAutoMoviePose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

export interface IWardrobeFootKeyPose {
  time: number;
  grip: IAutoMovieRigidTransform;
  pose: IAutoMoviePose;
}
