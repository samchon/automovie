import type {
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";

import type { GraspTrial } from "./GraspTrial";

/**
 * A query's stroke keys, built lazily from the asked and the displayed grasp
 * wrists.
 */
export type IStroke = (
  wrist: IAutoMovieMotionHumanHand.IWrist,
  shown: IAutoMovieMotionHumanHand.IWrist,
  trial?: GraspTrial,
) => Iterable<IAutoMovieMotionHumanGrasp.IKey>;
