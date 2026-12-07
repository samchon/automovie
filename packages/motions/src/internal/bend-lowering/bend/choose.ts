import type {
  IAutoMovieMotionHumanBend,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IChooseBody as IBendChooseBody } from "./IChooseBody";

/**
 * The strategy for a target: `auto` stoops above mid-shank and semi-squats
 * below (the plan squats instead where the semi-squat cannot reach).
 * Parameter body: The body's ankle height and shank.
 * Parameter target: The target point.
 * Parameter strategy: The requested strategy.
 * Returns: A concrete strategy.
 */
export function choose(
  body: IBendChooseBody,
  target: IAutoMovieVector3,
  strategy: IAutoMovieMotionHumanBend.Strategy,
): Exclude<IAutoMovieMotionHumanBend.Strategy, "auto"> {
  if (strategy !== "auto") return strategy;
  return target.y < body.measure.ankleHeight + 0.5 * body.measure.shank
    ? "semiSquat"
    : "stoop";
}
