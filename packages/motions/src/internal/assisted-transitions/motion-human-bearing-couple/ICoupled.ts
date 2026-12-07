import type { AutoMovieMotionHumanChannel } from "@automovie/interface";

import type { IHumanPlan } from "../../action-preparation/IHumanPlan";

/**
 * A role's motion and the channels it writes over its base.
 */
export interface ICoupled {
  plan: IHumanPlan;
  channels: readonly AutoMovieMotionHumanChannel[];
}
