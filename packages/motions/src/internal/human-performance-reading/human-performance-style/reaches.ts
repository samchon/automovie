import type {
  AutoMovieMotionHumanActionKey,
  IAutoMovieMotionHumanEffort,
  IAutoMovieMotionHumanStyle,
} from "@automovie/interface";

import type { IEffortParams } from "./IEffortParams";
import type { IGaitParams } from "./IGaitParams";
import type { IMannerParams } from "./IMannerParams";
import type { MannerPreference } from "./MannerPreference";
import { admits } from "./admits";

/**
 * For each preference the style states, whether it fills the action's own
 * control, or why not: the action sets that control itself (`explicit`), or
 * the family has no such free control (`unsupported`).
 */
export function reaches(
  family: AutoMovieMotionHumanActionKey,
  params: IGaitParams & IEffortParams & IMannerParams,
  style: IAutoMovieMotionHumanStyle,
): IAutoMovieMotionHumanStyle.IReach[] {
  const out: IAutoMovieMotionHumanStyle.IReach[] = [];
  if (style.armSwing !== undefined) {
    out.push(
      family !== "walk" && family !== "run"
        ? { type: "inactive", preference: "armSwing", reason: "unsupported" }
        : params.armSwing === undefined
          ? { type: "applied", preference: "armSwing" }
          : { type: "inactive", preference: "armSwing", reason: "explicit" },
    );
  }
  const { weight, space, flow }: IAutoMovieMotionHumanStyle.IEffort =
    style.effort ?? {};
  if (weight !== undefined || space !== undefined || flow !== undefined) {
    if (family !== "gesture" && !admits(family, "effort")) {
      out.push({
        type: "inactive",
        preference: "effort",
        reason: "unsupported",
      });
    } else {
      const own: IAutoMovieMotionHumanEffort.IEffort | undefined =
        family === "gesture" ? params.effort : params.manner?.effort;
      out.push(
        (weight !== undefined && own?.weight === undefined) ||
          (space !== undefined && own?.space === undefined) ||
          (flow !== undefined && own?.flow === undefined)
          ? { type: "applied", preference: "effort" }
          : { type: "inactive", preference: "effort", reason: "explicit" },
      );
    }
  }
  const members: readonly Exclude<MannerPreference, "effort">[] = [
    "intensity",
    "pace",
    "variation",
  ];
  for (const preference of members) {
    if (style[preference] === undefined) continue;
    if (!admits(family, preference)) {
      out.push({ type: "inactive", preference, reason: "unsupported" });
    } else {
      out.push(
        params.manner?.[preference] === undefined
          ? { type: "applied", preference }
          : { type: "inactive", preference, reason: "explicit" },
      );
    }
  }
  return out;
}
