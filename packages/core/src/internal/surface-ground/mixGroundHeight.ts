import { prepareLerp } from "../keyframes/envelopes/prepareLerp";

/**
 * Read an exact endpoint or interpolate two heights across a clamped fraction.
 */
export function mixGroundHeight(
  from: number,
  to: number,
  fraction: number,
): number {
  if (fraction === 0) return from;
  if (fraction === 1) return to;
  const difference: number = to - from;
  // A difference that overflows is interpolated from scaled endpoints.
  return Math.abs(difference) === Infinity
    ? prepareLerp(from, to)(fraction)
    : from + difference * fraction;
}
