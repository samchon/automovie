import type {
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IGaitContact } from "./IGaitContact";
import type { IGaitPlan } from "./IGaitPlan";

/** A plan placed on the film's clock and in the world. */
export interface IStancePlan {
  /** The film second the plan starts at, no earlier than the previous plan's end. */
  start: number;

  plan: IGaitPlan;

  /** The action that the contacts belong to. */
  action: string;

  /** Metres that a swinging foot rises over the higher of its two places. */
  lift: number;

  /** The world frame of the prop that the plan is given in. The world's own when absent. */
  frame?: IAutoMovieRigidTransform;

  /** What a contact bears on. The ground at its place when absent. */
  support?: (contact: IGaitContact) => Reader.IContact["support"];
}
