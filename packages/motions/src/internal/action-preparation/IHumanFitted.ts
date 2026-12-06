import type {
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";

import type { IHumanPlan } from "./IHumanPlan";

/**
 * A placed, composed act as its limbs are fitted: its clock, its instants, the
 * posture with its goals open, its body and the pose it was entered with.
 */
export interface IHumanFitted extends Pick<
  IHumanPlan,
  "end" | "events" | "contacts" | "posture" | "legsStill"
> {
  /** The performer's body. */
  body: IAutoMovieMotionHumanBody;

  /** The pose displayed as the act was entered. */
  entry: IAutoMoviePose;

  /**
   * Whether leg and arm seed preparation may share the pre-sampled posture
   * grid. Defaults to true when omitted; false retains separate source reads
   * when an open track can observe a live placement.
   */
  share?: boolean;
}
