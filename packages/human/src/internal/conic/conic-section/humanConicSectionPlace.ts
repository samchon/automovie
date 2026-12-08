import type {
  AutoMovieVector2Tuple,
  IAutoMovieHumanConicSection,
} from "@automovie/interface";

/**
 * Places a feature point and tangent on the chord from `p0` to `p2`.
 *
 * `t` is the chord fraction. `o` offsets right of travel in millimetres.
 * `h` turns the tangent in radians from the chord direction.
 */
export function humanConicSectionPlace(
  p0: AutoMovieVector2Tuple,
  p2: AutoMovieVector2Tuple,
  t: number,
  o: number,
  h: number,
): IAutoMovieHumanConicSection.IPlaceResult {
  const d: AutoMovieVector2Tuple = [p2[0] - p0[0], p2[1] - p0[1]];
  const length: number = Math.hypot(d[0], d[1]) || 1;
  const angle: number = Math.atan2(d[1], d[0]) + h;
  return {
    point: [
      p0[0] + t * d[0] + (o * d[1]) / length,
      p0[1] + t * d[1] - (o * d[0]) / length,
    ],
    tangent: [Math.cos(angle), Math.sin(angle)],
  };
}
