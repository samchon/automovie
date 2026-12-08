import type {
  AutoMovieMotionHumanActionKey,
  IAutoMovieMotionHumanStyle,
} from "@automovie/interface";

import type { IMannerParams } from "./IMannerParams";
import { admits } from "./admits";

/**
 * Whether one of the style's scalar manner preferences reaches an action;
 * none when the style states none.
 */
export function reachManner(
  family: AutoMovieMotionHumanActionKey,
  resolved: object,
  style: IAutoMovieMotionHumanStyle,
  preference: "intensity" | "pace" | "variation",
): IAutoMovieMotionHumanStyle.IReach | undefined {
  if (style[preference] === undefined) return undefined;
  if (!admits(family, preference))
    return { type: "inactive", preference, reason: "unsupported" };
  return (resolved as IMannerParams).manner?.[preference] === undefined
    ? { type: "applied", preference }
    : { type: "inactive", preference, reason: "explicit" };
}
