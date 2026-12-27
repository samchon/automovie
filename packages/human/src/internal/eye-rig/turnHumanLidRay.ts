import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Turn a direction about the middle of the eye (Rodrigues).
 *
 * @param ray Direction, which keeps its length.
 * @param x Axis times the angle in radians, as `measureHumanLidTurn` gives it.
 */
export function turnHumanLidRay(
  ray: AutoMovieVector3Tuple,
  x: number,
  y: number,
  z: number,
): AutoMovieVector3Tuple {
  const angle: number = AutoMovieGeometryMath.hypot(x, y, z);
  if (angle === 0) return [...ray];
  const [a, b, c]: AutoMovieVector3Tuple = [x / angle, y / angle, z / angle];
  const cos: number = AutoMovieGeometryMath.cos(angle);
  const sin: number = AutoMovieGeometryMath.sin(angle);
  const along: number = (1 - cos) * (a * ray[0] + b * ray[1] + c * ray[2]);
  return [
    cos * ray[0] + sin * (b * ray[2] - c * ray[1]) + along * a,
    cos * ray[1] + sin * (c * ray[0] - a * ray[2]) + along * b,
    cos * ray[2] + sin * (a * ray[1] - b * ray[0]) + along * c,
  ];
}
