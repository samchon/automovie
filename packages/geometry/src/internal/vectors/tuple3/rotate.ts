import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { writeSineCosine } from "../../binary64/binary64Operations/writeSineCosine";
import { cross } from "./cross";
import { dot } from "./dot";
import { rotateWithSineCosine } from "./rotateWithSineCosine";

// Copy both scalars into the call before any vector getter can re-enter.
const trigonometry: Float64Array = new Float64Array(2);

// Rodrigues' rotation formula, a cos θ + (k × a) sin θ + k (k · a)(1 − cos θ).
export function rotate(
  a: Readonly<AutoMovieVector3Tuple>,
  axis: Readonly<AutoMovieVector3Tuple>,
  angle: number,
  perpendicular: Readonly<AutoMovieVector3Tuple> = cross(axis, a),
  projection: number = dot(axis, a),
  out: AutoMovieVector3Tuple = [0, 0, 0],
): AutoMovieVector3Tuple {
  writeSineCosine(angle, trigonometry, 0);
  return rotateWithSineCosine(
    a, axis, trigonometry[0]!, trigonometry[1]!, perpendicular, projection, out,
  );
}
