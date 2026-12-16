import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanForceSustainedInput,
  IAutoMovieMotionHumanPreparedHold,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import type { IHumanRetiming } from "./IHumanRetiming";

/**
 * Refuse to retime data that reads time itself: a launched or caught prop under
 * a scale, since its flight falls under gravity, and a force read by a function
 * of seconds under any move, since its seconds would no longer be the motion's.
 */
export function admitHumanRetiming(
  part: IAutoMovieMotionHumanPreparedPart,
  { offset, scale }: IHumanRetiming,
): IAutoMovieResult<undefined, IAutoMovieMotionError, null> {
  const errors: IAutoMovieMotionError[] = [];
  if (!Number.isFinite(offset))
    errors.push(toHumanMotionError({
      kind: "parameter", axis: "offset", value: offset,
      reason: "a retimed part needs a finite start",
      fix: "supply a finite offset in seconds",
    }));
  if (!Number.isFinite(scale) || scale <= 0)
    errors.push(toHumanMotionError({
      kind: "parameter", axis: "scale", value: scale,
      reason: "a retimed part must advance through its ordered keys",
      fix: "supply a positive finite time scale",
    }));
  if (
    scale !== 1 &&
    (part.launches.length !== 0 ||
      part.holds.some(
        (hold: IAutoMovieMotionHumanPreparedHold): boolean =>
          hold.caught !== undefined,
      ))
  )
    errors.push(toHumanMotionError({
      kind: "rule",
      axis: "scale",
      value: scale,
      feasible: { kind: "range", minimum: 1, maximum: 1, unit: "" },
      reason: "a part that launches or catches a prop cannot be scaled in time, since its flight falls under gravity",
      fix: "prepare it at its own pace and only move it",
    }));
  if (
    (offset !== 0 || scale !== 1) &&
    part.forces.some(
      (force: IAutoMovieMotionHumanForceSustainedInput): boolean =>
        typeof force.force === "function" ||
        ("type" in force.force && force.force.type === "rule"),
    )
  )
    errors.push(toHumanMotionError({
      kind: "rule",
      axis: "offset",
      value: offset,
      feasible: { kind: "range", minimum: 0, maximum: 0, unit: "s" },
      reason: "a force read by a function of seconds cannot be retimed",
      fix: "prepare it at its place",
    }));
  return errors.length === 0
    ? { success: true, value: undefined }
    : { success: false, value: null, errors };
}
