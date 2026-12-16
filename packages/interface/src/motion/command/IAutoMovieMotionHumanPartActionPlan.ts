import type { IAutoMovieMotionHumanActionPlan } from "../human/action/IAutoMovieMotionHumanActionPlan";

/** Place the action at its reached support and project the admitted part. */
export interface IAutoMovieMotionHumanPartActionPlan {
  /** Native operation selected by the declaration. */
  readonly type: "actionPlan";

  /** Live inputs read when this operation is reached. */
  readonly props: { readonly plan: IAutoMovieMotionHumanActionPlan; readonly skipCarrier?: boolean };
}
