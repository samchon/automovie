import type { IAutoMovieMotionHumanPhasesScaled } from "@automovie/interface";

/** Equal Froude numbers give times proportional to the square root of
 * length (Alexander 1984, doi:10.1177/027836498400300205). */
export function scaledSeconds(
  { duration, reference }: IAutoMovieMotionHumanPhasesScaled,
  size: number | undefined,
): number | "service" | "timing" {
  if (
    !(reference > 0 &&
    duration >= 0 &&
    Number.isFinite(reference) &&
    Number.isFinite(duration))
  )
    return "timing";
  if (!duration) return 0;
  if (size === undefined) return "service";
  if (!(size > 0 && Number.isFinite(size))) return "timing";
  // A ratio may overflow or lose precision in the subnormal range even
  // though the square roots of both operands are normal.
  const ratio: number = size / reference;
  const factor: number = Number.isFinite(ratio) && ratio >= 2.2250738585072014e-308
    ? Math.sqrt(ratio)
    : Math.sqrt(size) / Math.sqrt(reference);
  const seconds: number = duration * factor;
  return seconds > 0 && Number.isFinite(seconds) ? seconds : "timing";
}
