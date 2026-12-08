import type {
  AutoMovieVector2Tuple,
  IAutoMovieHumanConicSection,
} from "@automovie/interface";

/**
 * Recovers a feature's remaining-chord share, offset and tangent turn.
 *
 * `previous` is the preceding feature's position as a fraction of the chord.
 */
export function humanConicSectionUnplace(
  p0: AutoMovieVector2Tuple,
  p2: AutoMovieVector2Tuple,
  p: AutoMovieVector2Tuple,
  heading: number,
  previous: number,
): IAutoMovieHumanConicSection.IUnplaceResult {
  const d: AutoMovieVector2Tuple = [p2[0] - p0[0], p2[1] - p0[1]];
  const square: number = d[0] * d[0] + d[1] * d[1] || 1;
  const q: AutoMovieVector2Tuple = [p[0] - p0[0], p[1] - p0[1]];
  const h: number = heading - Math.atan2(d[1], d[0]);
  const t: number = (q[0] * d[0] + q[1] * d[1]) / square;
  return {
    values: [
      (t - previous) / Math.max(1e-9, 1 - previous),
      (q[0] * d[1] - q[1] * d[0]) / Math.sqrt(square),
      Math.atan2(Math.sin(h), Math.cos(h)),
    ],
    t,
  };
}
