import type { IHumanPlan } from "../../action-preparation/IHumanPlan";
import type { IHumanPlanOver } from "../../action-preparation/IHumanPlanOver";

/** The channels and arrival of a placed summary, including a playable prefix. */
export interface IMotionPlacementProjection {
  readonly over?: IHumanPlanOver;
  readonly hands?: IHumanPlan["hands"];
  /** Published only when placement completes. */
  readonly decisive?: string;
}
