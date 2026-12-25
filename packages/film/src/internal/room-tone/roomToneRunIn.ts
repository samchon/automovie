import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IRoomToneSlope } from "./IRoomToneSlope";

/**
 * Samples after which the slowest pole of the slope, at −a1, has fallen to a
 * millionth (−120 dB): ln(1e−6) / ln(r) for the largest pole radius r.
 */
export function roomToneRunIn(slope: readonly IRoomToneSlope[]): number {
  if (slope.length === 0) return 0;
  const radius: number = Math.max(
    ...slope.map((section: IRoomToneSlope): number => Math.abs(section.a1)),
  );
  return Math.ceil(
    AutoMovieGeometryMath.log(1e-6) / AutoMovieGeometryMath.log(radius),
  );
}
