import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

import type { AutoMovieCoreMotionPath } from "../../motion/trajectory/AutoMovieCoreMotionPath";
import { prepareRouteNearest } from "./prepareRouteNearest";
import { prepareRouteSample } from "./prepareRouteSample";
import { route } from "./route";

/**
 * Reads a planned trajectory's route as a path with the plan's own distances.
 */
export function pathFromPlan(
  plan: IAutoMovieMotionTrajectory.IPlan,
): AutoMovieCoreMotionPath.IPrepared {
  const sampleAt: (distance: number) => AutoMovieCoreMotionPath.ISample =
    prepareRouteSample(plan);
  return {
    length: plan.length,
    closed: false,
    at: sampleAt,
    nearest: prepareRouteNearest(sampleAt, route(plan, sampleAt)),
  };
}
