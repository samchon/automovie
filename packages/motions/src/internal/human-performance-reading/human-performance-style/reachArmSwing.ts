import type {
  AutoMovieMotionHumanActionKey,
  IAutoMovieMotionHumanStyle,
} from "@automovie/interface";

import type { IGaitParams } from "./IGaitParams";

/**
 * Whether the style's arm swing reaches an action; none when it states none.
 */
export function reachArmSwing(
  family: AutoMovieMotionHumanActionKey,
  resolved: object,
  style: IAutoMovieMotionHumanStyle,
): IAutoMovieMotionHumanStyle.IReach | undefined {
  if (style.armSwing === undefined) return undefined;
  if (family !== "walk" && family !== "run")
    return { type: "inactive", preference: "armSwing", reason: "unsupported" };
  return (resolved as IGaitParams).armSwing === undefined
    ? { type: "applied", preference: "armSwing" }
    : { type: "inactive", preference: "armSwing", reason: "explicit" };
}
