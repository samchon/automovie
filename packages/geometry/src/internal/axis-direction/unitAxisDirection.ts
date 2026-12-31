import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import { MINIMUM_NORMAL_BINARY64 } from "../binary64/MINIMUM_NORMAL_BINARY64";
import { hypotBinary64 } from "../binary64/binary64Operations";

/**
 * A unit direction of `vector` with norm `norm`, scaling by the largest
 * component first when the norm is subnormal or overflows; a zero norm returns
 * the input for the caller's admission path.
 */
export function unitAxisDirection(
  vector: AutoMovieVector3Tuple,
  norm: number,
): AutoMovieVector3Tuple {
  if (norm <= 0) return vector;

  // A component past half the largest double overflows the norm, which is
  // then measured on the scaled vector.
  const magnitude: number = Math.max(
    Math.abs(vector[0]),
    Math.abs(vector[1]),
    Math.abs(vector[2]),
  );
  if (
    norm >= MINIMUM_NORMAL_BINARY64 &&
    magnitude <= Number.MAX_VALUE / 2
  )
    return AutoMovieGeometrySolidVector.scale(vector, 1 / norm);
  if (magnitude <= 0) return vector;
  const scaled: AutoMovieVector3Tuple = [
    vector[0] / magnitude,
    vector[1] / magnitude,
    vector[2] / magnitude,
  ];
  return AutoMovieGeometrySolidVector.scale(
    scaled,
    1 / hypotBinary64(scaled[0], scaled[1], scaled[2]),
  );
}
