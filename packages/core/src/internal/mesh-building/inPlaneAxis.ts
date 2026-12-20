import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

const dot = AutoMovieGeometryVector3.dot;
const normalize = AutoMovieGeometryVector3.normalize;
const scale = AutoMovieGeometryVector3.scale;
const subtract = AutoMovieGeometryVector3.subtract;

/*
 * One world axis projected into a plane and renormalized.
 */
export function inPlaneAxis(
  axis: IAutoMovieVector3,
  normal: IAutoMovieVector3,
): IAutoMovieVector3 {
  return normalize(subtract(axis, scale(normal, dot(axis, normal))));
}
