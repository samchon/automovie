import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

import type { AutoMovieEngineMotionPath } from "../../motion/AutoMovieEngineMotionPath";
import { prepareRouteSample } from "./prepareRouteSample";
import { prepareRouteNearest } from "./prepareRouteNearest";
import { route } from "./route";

/**
 * Reads a planned trajectory's route as a path with the plan's own distances.
 */
export function pathFromPlan(plan: IAutoMovieMotionTrajectory.IPlan): AutoMovieEngineMotionPath.IPrepared {
  const sampleAt: (distance: number) => AutoMovieEngineMotionPath.ISample =
    prepareRouteSample(plan);
  return {
    length: plan.length,
    closed: false,
    at: sampleAt,
    nearest: prepareRouteNearest(sampleAt, route(plan, sampleAt)),
  };
}
