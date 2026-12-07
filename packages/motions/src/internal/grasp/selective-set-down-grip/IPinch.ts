import type {
  IAutoMoviePose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** The pinch on the selected box: the digits as fitted and the box's frame. */
export interface IPinch {
  pose: IAutoMoviePose;
  frame: IAutoMovieRigidTransform;
}
