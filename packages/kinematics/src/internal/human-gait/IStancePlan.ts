import type {
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IGaitContact } from "./IGaitContact";
import type { IGaitMotion } from "./IGaitMotion";
import type { IGaitPlan } from "./IGaitPlan";

/** A plan placed on the film's clock and in the world. */
export interface IStancePlan {
  /** The film second the plan starts at, no earlier than the previous plan's end. */
  start: number;

  plan: Pick<IGaitPlan, "seconds" | "contacts" | "events">;

  /** The root's reference path by the seconds of the plan. */
  guide: (second: number) => IGaitMotion;

  /** The action that the contacts belong to. */
  action: string;

  /** Metres that a swinging foot rises over the higher of its two places. */
  lift: number;

  /** The world frame of the prop that the plan is given in. The world's own when absent. */
  frame?: IAutoMovieRigidTransform;

  /** The film second of a second of the plan, where it is known more exactly than by their sum. */
  film?: (second: number) => number | undefined;

  /** What a contact bears on. The ground at its place when absent. */
  support?: (contact: IGaitContact) => Reader.IContact["support"];
}
