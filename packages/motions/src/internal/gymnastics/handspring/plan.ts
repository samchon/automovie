import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanHandspring, IAutoMovieMotionHumanActionPlan } from "@automovie/interface";

import { over as handspringOver } from "./over";

/**
 * Plan a front handspring on the floor.
 * Parameter context: The action's context.
 * Returns: The plan.
 * When the hands do not come down before the release,
 * or no rate up to the bound lands the body.
 */
export function plan(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHandspring.IParams>,
): IAutoMovieMotionHumanActionPlan {
  return handspringOver(context, {
    height: 0,
    support: { kind: "ground" },
    within: (): void => {},
  });
}
