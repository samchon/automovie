import type { AutoMovieVector2Tuple } from "@automovie/interface";

/** Meeting point of two tangent lines; the chord midpoint when they are parallel. */
export function humanConicSectionMeet(
  p0: AutoMovieVector2Tuple,
  t0: AutoMovieVector2Tuple,
  p2: AutoMovieVector2Tuple,
  t2: AutoMovieVector2Tuple,
): AutoMovieVector2Tuple {
  const den: number = t0[0] * t2[1] - t0[1] * t2[0];
  if (den === 0) return [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2];
  const a: number = ((p2[0] - p0[0]) * t2[1] - (p2[1] - p0[1]) * t2[0]) / den;
  return [p0[0] + a * t0[0], p0[1] + a * t0[1]];
}
