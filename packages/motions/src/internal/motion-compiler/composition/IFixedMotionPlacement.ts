import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBinding,
} from "@automovie/interface";

import type { IHumanPlanOver } from "../../action-preparation/IHumanPlanOver";

/** Admit a named phase for the placed span and take the event from the declared stage. */
export interface IFixedMotionPlacement {
  readonly type: "fixed";
  readonly phase: string;
  /** The family the placed action always publishes. */
  readonly family?: IAutoMovieMotionHumanBinding["family"];
  /** Emit a prior refusal on the part itself or after composing its available value. */
  readonly merge: "part" | "placement";
  readonly decisive: "contact" | "motion" | "none";
  /**
   * Judge the part and its decisive event by placement alone. A refused source
   * still withholds the cuts and the event, and its findings lead the result.
   */
  readonly prefix?: "placed";
  readonly yields?: "source";
  readonly overlay?: (
    context: IAutoMovieMotionHumanActionContext,
    plan: IAutoMovieMotionHumanActionPlan,
    end: number,
  ) => IHumanPlanOver | undefined;
  readonly offers?: "source";
}
