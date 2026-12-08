import type {
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";

export type GraspUseReader = (
  shown: IAutoMovieMotionHumanHand.IWrist,
) => IAutoMovieMotionHumanGrasp.IKey;
