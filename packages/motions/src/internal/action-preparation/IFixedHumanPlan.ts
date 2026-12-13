import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

/** A placement's own immutable plan, available only to that action's settlement. */
export interface IFixedHumanPlan<Result> {
  placed?: Pick<IAutoMovieMotionHumanActionContext, "body" | "entry" | "offset" | "tempo"> & {
    inputs: object;
    result: Result;
  };
}
