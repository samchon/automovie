import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBalance,
} from "@automovie/interface";

import type { IBalanced as IHumanPhysicsBalanced } from "./IBalanced";

/**
 * Only a planner which received the option declares its result, including an
 * explicitly inactive window.
 */
export function declared(
  params: IHumanPhysicsBalanced,
  window: IAutoMovieMotionHumanBalance.Window,
): Pick<IAutoMovieMotionHumanActionPlan, "balanceWindow"> {
  return params.balance === undefined ? {} : { balanceWindow: window };
}
