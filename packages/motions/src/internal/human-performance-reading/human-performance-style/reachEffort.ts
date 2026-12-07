import type {
  AutoMovieMotionHumanActionKey,
  IAutoMovieMotionHumanEffort,
  IAutoMovieMotionHumanStyle,
} from "@automovie/interface";

import type { IEffortParams } from "./IEffortParams";

/**
 * Whether the style's Effort reaches an action; none when it states no
 * factor.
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
  if (family !== "gesture")
    return { type: "inactive", preference: "effort", reason: "unsupported" };
  const own: IAutoMovieMotionHumanEffort.IEffort | undefined = (
    resolved as IEffortParams
  ).effort;
  return (weight !== undefined && own?.weight === undefined) ||
    (space !== undefined && own?.space === undefined) ||
    (flow !== undefined && own?.flow === undefined)
    ? { type: "applied", preference: "effort" }
    : { type: "inactive", preference: "effort", reason: "explicit" };
}
