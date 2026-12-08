import type {
  AutoMovieMotionHumanActionKey,
  IAutoMovieMotionHumanStyle,
} from "@automovie/interface";

import { reachArmSwing as humanPerformanceStyleReachArmSwing } from "./reachArmSwing";
import { reachEffort as humanPerformanceStyleReachEffort } from "./reachEffort";

/**
 * Whether each preference the style states reaches an action, and why not.
 */
export function reaches(
  family: AutoMovieMotionHumanActionKey,
  resolved: object,
  style: IAutoMovieMotionHumanStyle,
): IAutoMovieMotionHumanStyle.IReach[] {
  const swing: IAutoMovieMotionHumanStyle.IReach | undefined = humanPerformanceStyleReachArmSwing(
    family,
    resolved,
    style,
  );
  const effort: IAutoMovieMotionHumanStyle.IReach | undefined = humanPerformanceStyleReachEffort(
    family,
    resolved,
    style,
  );
  return [
    ...(swing === undefined ? [] : [swing]),
    ...(effort === undefined ? [] : [effort]),
  ];
}
