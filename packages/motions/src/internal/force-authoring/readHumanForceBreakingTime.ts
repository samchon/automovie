import type { IAutoMovieMotionHumanForce } from "@automovie/interface";

/**
 * When a constant pull breaks a base: the inverse of `breaking`.
 *
 * The instant is `T = ln(1 + e M ω² / F) / ω`.
 *
 * Refusals: none. Skill and seed change nothing.
 *
 * @param props The partner's mass, its eigenfrequency, the base's extent
 *   along the pull and the pull.
 * @returns Seconds since the pull began; `Infinity` for a pull of zero or
 *   less, which never breaks the base.
 */
export function readHumanForceBreakingTime(
  props: IAutoMovieMotionHumanForce.IBrokenProps,
): number {
  const { mass, frequency, edge, force } = props;
  if (force <= 0) return Number.POSITIVE_INFINITY;
  return (
    Math.log1p((edge * mass * frequency * frequency) / force) / frequency
  );
}
