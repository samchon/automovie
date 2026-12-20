import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import { AXIS_DIRECTION_MINIMUM_NORMAL } from "./AXIS_DIRECTION_MINIMUM_NORMAL";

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
  const magnitude: number = Math.max(...vector.map(Math.abs));
  if (
    norm >= AXIS_DIRECTION_MINIMUM_NORMAL &&
    magnitude <= Number.MAX_VALUE / 2
  )
    return AutoMovieGeometrySolidVector.scale(vector, 1 / norm);
  if (magnitude <= 0) return vector;
  const scaled: AutoMovieVector3Tuple = vector.map(
    (value: number): number => value / magnitude,
  ) as AutoMovieVector3Tuple;
  return AutoMovieGeometrySolidVector.scale(scaled, 1 / Math.hypot(...scaled));
}
