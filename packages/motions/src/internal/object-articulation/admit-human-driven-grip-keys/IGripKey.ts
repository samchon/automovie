import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

export interface IGripKey {
  time: number;
  frame: IAutoMovieRigidTransform;
  posture: IAutoMovieMotionHumanPosture;
}
