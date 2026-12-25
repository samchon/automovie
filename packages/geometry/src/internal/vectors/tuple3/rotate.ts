import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { cosBinary64 } from "../../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../../binary64/binary64Operations/sinBinary64";
import { cross } from "./cross";
import { dot } from "./dot";

// Rodrigues' rotation formula, a cos θ + (k × a) sin θ + k (k · a)(1 − cos θ).
export function rotate(
  a: Readonly<AutoMovieVector3Tuple>,
  axis: Readonly<AutoMovieVector3Tuple>,
  angle: number,
  perpendicular: Readonly<AutoMovieVector3Tuple> = cross(axis, a),
  projection: number = dot(axis, a),
  out: AutoMovieVector3Tuple = [0, 0, 0],
): AutoMovieVector3Tuple {
  const c: number = cosBinary64(angle);
  const s: number = sinBinary64(angle);
  const parallel: number = projection * (1 - c);
  out[0] = a[0] * c + perpendicular[0] * s + axis[0] * parallel;
  out[1] = a[1] * c + perpendicular[1] * s + axis[1] * parallel;
  out[2] = a[2] * c + perpendicular[2] * s + axis[2] * parallel;
  return out;
}
