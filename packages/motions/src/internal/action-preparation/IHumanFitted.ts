import type {
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";

import type { IHumanPlan } from "../../compose/prepared/IHumanPlan";

/*
 * A placed, composed act as its limbs are fitted: its clock, its instants, the
 * posture with its goals open, its body and the pose it was entered with.
 */
export interface IHumanFitted extends Pick<
  IHumanPlan,
  "end" | "events" | "contacts" | "posture" | "legsStill"
> {
  /* The performer's body. */
  body: IAutoMovieMotionHumanBody;

  /* The pose displayed as the act was entered. */
  entry: IAutoMoviePose;
}
