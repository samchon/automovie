import type { IAutoMovieMotionError } from "../../errors/IAutoMovieMotionError";
import type { IAutoMovieResult } from "../../errors/IAutoMovieResult";
import type { IAutoMovieMotionHumanActionPlan } from "../human/action/IAutoMovieMotionHumanActionPlan";

/** Place the action at its reached support and project the admitted part. */
export interface IAutoMovieMotionHumanPartActionPlan {
  /** Native operation selected by the declaration. */
  readonly type: "actionPlan";

  /** A plan or the planner's outcome, including any independently playable prefix. */
  readonly props: { readonly skipCarrier?: boolean } & (
    | { readonly plan: IAutoMovieMotionHumanActionPlan; readonly source?: never }
    | {
        readonly plan?: never;
        readonly source: IAutoMovieResult<
          IAutoMovieMotionHumanActionPlan,
          IAutoMovieMotionError,
          IAutoMovieMotionHumanActionPlan | null
        >;
      }
  );
}
