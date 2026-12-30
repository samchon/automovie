import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { cross } from "./cross";
import { dot } from "./dot";

// Rodrigues' rotation formula, a cos θ + (k × a) sin θ + k (k · a)(1 − cos θ).
export function rotateWithSineCosine(
  a: Readonly<AutoMovieVector3Tuple>,
  axis: Readonly<AutoMovieVector3Tuple>,
  s: number,
  c: number,
  perpendicular: Readonly<AutoMovieVector3Tuple> = cross(axis, a),
  projection: number = dot(axis, a),
  out: AutoMovieVector3Tuple = [0, 0, 0],
): AutoMovieVector3Tuple {
  const parallel: number = projection * (1 - c);
  out[0] = a[0] * c + perpendicular[0] * s + axis[0] * parallel;
  out[1] = a[1] * c + perpendicular[1] * s + axis[1] * parallel;
  out[2] = a[2] * c + perpendicular[2] * s + axis[2] * parallel;
  return out;
}
