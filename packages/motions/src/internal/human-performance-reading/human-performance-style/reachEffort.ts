import type {
  AutoMovieMotionHumanActionKey,
  IAutoMovieMotionHumanEffort,
  IAutoMovieMotionHumanStyle,
} from "@automovie/interface";

import type { IEffortParams } from "./IEffortParams";
import type { IMannerParams } from "./IMannerParams";
import { admits } from "./admits";

/**
 * Whether the style's Effort reaches an action: a `gesture`'s own `effort`,
 * or the `manner.effort` of an action whose manner admits Effort. None when
 * the style states no factor.
 */
export function reachEffort(
  family: AutoMovieMotionHumanActionKey,
  resolved: object,
  style: IAutoMovieMotionHumanStyle,
): IAutoMovieMotionHumanStyle.IReach | undefined {
  const { weight, space, flow }: IAutoMovieMotionHumanStyle.IEffort =
    style.effort ?? {};
  if (weight === undefined && space === undefined && flow === undefined)
    return undefined;
  const own: IAutoMovieMotionHumanEffort.IEffort | undefined =
    family === "gesture"
      ? (resolved as IEffortParams).effort
      : admits(family, "effort")
        ? (resolved as IMannerParams).manner?.effort
        : undefined;
  if (family !== "gesture" && !admits(family, "effort"))
    return { type: "inactive", preference: "effort", reason: "unsupported" };
  return (weight !== undefined && own?.weight === undefined) ||
    (space !== undefined && own?.space === undefined) ||
    (flow !== undefined && own?.flow === undefined)
    ? { type: "applied", preference: "effort" }
    : { type: "inactive", preference: "effort", reason: "explicit" };
}
