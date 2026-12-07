import type {
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanGrasp,
} from "@automovie/interface";

export type GraspUseReader = (
  shown: IAutoMovieMotionHumanHand.IWrist,
) => IAutoMovieMotionHumanGrasp.IKey;
