import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanOperate, IAutoMovieMotionHumanActionPlan } from "@automovie/interface";

/**
 * A routed operation.
 */
export interface IRouted {
  /**
   * The context, an insertion's depth resolved.
   */
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanOperate.IParams>;

  /**
   * The long insertion's plan, when it applies.
   */
  plan?: IAutoMovieMotionHumanActionPlan;
}
