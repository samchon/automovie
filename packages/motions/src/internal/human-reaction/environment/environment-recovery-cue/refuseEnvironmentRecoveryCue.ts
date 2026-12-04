import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";

/**
 * The recovery's parameter refusal.
 * Parameter axis: The refused parameter.
 * Parameter value: Its value.
 * Parameter reason: Why it is refused.
 * Returns: The refusal.
 */
export function refuseEnvironmentRecoveryCue(
  axis: string,
  value: unknown,
  reason: string,
): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis,
    value,
    reason,
    fix: "use a compatible source and outcome at the actual walking contact cue",
  });
}
