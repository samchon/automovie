import type {
  AutoMovieMotionHumanActionKey,
  IAutoMovieMotionHumanStyle,
} from "@automovie/interface";

import { reachArmSwing as humanPerformanceStyleReachArmSwing } from "./reachArmSwing";
import { reachEffort as humanPerformanceStyleReachEffort } from "./reachEffort";
import { reachManner as humanPerformanceStyleReachManner } from "./reachManner";

/**
 * Whether each preference the style states reaches an action, and why not, in
 * the order `armSwing`, `effort`, `intensity`, `pace`, `variation`.
 */
export function reaches(
  family: AutoMovieMotionHumanActionKey,
  resolved: object,
  style: IAutoMovieMotionHumanStyle,
): IAutoMovieMotionHumanStyle.IReach[] {
  return [
    humanPerformanceStyleReachArmSwing(family, resolved, style),
    humanPerformanceStyleReachEffort(family, resolved, style),
    humanPerformanceStyleReachManner(family, resolved, style, "intensity"),
    humanPerformanceStyleReachManner(family, resolved, style, "pace"),
    humanPerformanceStyleReachManner(family, resolved, style, "variation"),
  ].filter(
    (
      reach: IAutoMovieMotionHumanStyle.IReach | undefined,
    ): reach is IAutoMovieMotionHumanStyle.IReach => reach !== undefined,
  );
}
