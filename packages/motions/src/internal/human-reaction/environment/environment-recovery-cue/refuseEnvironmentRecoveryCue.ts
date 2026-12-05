import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";

/**
 * The recovery's parameter refusal on `axis`.
 *
 * @param axis The refused parameter.
 * @param value Its value.
 * @param reason Why it is refused.
 * @returns The refusal.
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
