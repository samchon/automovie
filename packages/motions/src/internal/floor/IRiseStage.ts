import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

/** Arrival cue and timing range of a rise stage. */
export interface IRiseStage {
  stage: IAutoMovieMotionHumanBase.RiseStage;
  event: string;
  length: IAutoMovieMotionHumanPhases.Length;
}
