import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanActionPlan } from "@automovie/interface";

import type { IHumanPlanOver } from "../../action-preparation/IHumanPlanOver";

/** Admit a named phase for the placed span and take the event from the declared stage. */
export interface IFixedMotionPlacement {
  readonly type: "fixed";
  readonly phase: string;
  /** Emit a prior refusal on the part itself or after composing its available value. */
  readonly merge: "part" | "placement";
  readonly decisive: "contact" | "motion";
  readonly yields?: "source";
  readonly overlay?: (
    context: IAutoMovieMotionHumanActionContext,
    plan: IAutoMovieMotionHumanActionPlan,
    end: number,
  ) => IHumanPlanOver | undefined;
  readonly offers?: "source";
}
