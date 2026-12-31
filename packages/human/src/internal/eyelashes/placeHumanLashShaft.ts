import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Turn a whole shaft with its seat and write its posed points in root order.
 *
 * @param path Packed rest offsets in metres.
 * @param turn Axis times the angle of the root about the eye, in radians.
 * @param seat Posed root in metres.
 * @param points Packed output for all shafts.
 * @param at First coordinate of this shaft.
 * @returns First coordinate after this shaft.
 */
export function placeHumanLashShaft(
  path: Float64Array,
  turn: AutoMovieVector3Tuple,
  seat: AutoMovieVector3Tuple,
  points: Float64Array,
  at: number,
): number {
  const end: number = path.length;
  if (end === 0) return at;
  const [x, y, z]: AutoMovieVector3Tuple = turn;
  const angle: number = AutoMovieGeometryMath.hypot(x, y, z);
  if (angle === 0) {
    for (let k: number = 0; k < end; k += 3) {
      points[at++] = seat[0] + path[k]!;
      points[at++] = seat[1] + path[k + 1]!;
      points[at++] = seat[2] + path[k + 2]!;
    }
    return at;
  }
  // Same operation order as turnHumanLidRay, with one axis for all offsets.
  const a: number = x / angle;
  const b: number = y / angle;
  const c: number = z / angle;
  const cos: number = AutoMovieGeometryMath.cos(angle);
  const sin: number = AutoMovieGeometryMath.sin(angle);
  const complement: number = 1 - cos;
  for (let k: number = 0; k < end; k += 3) {
    const u: number = path[k]!;
    const v: number = path[k + 1]!;
    const w: number = path[k + 2]!;
    const along: number = complement * (a * u + b * v + c * w);
    points[at++] = seat[0] + (cos * u + sin * (b * w - c * v) + along * a);
    points[at++] = seat[1] + (cos * v + sin * (c * u - a * w) + along * b);
    points[at++] = seat[2] + (cos * w + sin * (a * v - b * u) + along * c);
  }
  return at;
}
