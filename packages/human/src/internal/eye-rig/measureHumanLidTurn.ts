import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * The shortest turn about the middle of the eye that brings one direction onto another.
 *
 * Two angles about an axis of the eye would tell the same turn, but both canthi lie next to
 * its lateral axis, where such angles jump between neighbours. This vector does not.
 *
 * @param from Direction from the middle of the eye, of any length.
 * @param to The other one.
 * @returns Axis times the angle in radians, zero for equal and for opposite directions.
 */
export function measureHumanLidTurn(
  from: AutoMovieVector3Tuple,
  to: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  const cross: AutoMovieVector3Tuple = [
    from[1] * to[2] - from[2] * to[1],
    from[2] * to[0] - from[0] * to[2],
    from[0] * to[1] - from[1] * to[0],
  ];
  const sine: number = AutoMovieGeometryMath.hypot(...cross);
  if (sine === 0) return [0, 0, 0];
  const share: number = AutoMovieGeometryMath.atan2(sine, from[0] * to[0] + from[1] * to[1] + from[2] * to[2]) /
    sine;
  return [cross[0] * share, cross[1] * share, cross[2] * share];
}
