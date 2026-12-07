import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface ILadderGrip {
  point: IAutoMovieVector3;
  target: IAutoMovieMotionHumanBase.IHoldTarget;
}
