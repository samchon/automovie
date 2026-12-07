import type {
  IAutoMovieMotionHumanHand,
  IAutoMovieVector3,
} from "@automovie/interface";

export type IWristBend = (
  wrist: IAutoMovieMotionHumanHand.IWrist,
) => IAutoMovieVector3;
