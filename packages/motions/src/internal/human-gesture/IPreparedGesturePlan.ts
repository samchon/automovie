import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";
import type { IHumanPlan } from "../../compose/prepared/IHumanPlan";

/*
 * What a gesture's planned posture reads.
 */
/** The gesture owns whole channels when it plays over a carrier. */
export interface IPreparedGesturePlan extends IHumanPlan {
  phases: IAutoMovieMotionHumanPhases<IAutoMovieMotionHumanGesture.Instant>;
  channels?: readonly AutoMovieMotionHumanChannel[];
}
