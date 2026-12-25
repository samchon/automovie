import type { IAutoMovieVector3 } from "@automovie/interface";

import { addScaled } from "../../vectors/vector3/addScaled";
import { cross } from "../../vectors/vector3/cross";
import { dot } from "../../vectors/vector3/dot";
import { length } from "../../vectors/vector3/length";
import { normalize } from "../../vectors/vector3/normalize";
import { BASIS_ROUNDOFF } from "./BASIS_ROUNDOFF";
import { alignedBasis } from "./alignedBasis";

/**
 * The orthonormal right-handed basis nearest to three unit columns by
 * Gram-Schmidt in the order X, Y, Z.
 *
 * Columns that are square to each other up to rounding are returned as they
 * are, so a rotation keeps its exact numbers.
 */
export function straightenBasis(
  columns: readonly IAutoMovieVector3[],
): readonly IAutoMovieVector3[] {
  const [x, y, z] = columns as [
    IAutoMovieVector3,
    IAutoMovieVector3,
    IAutoMovieVector3,
  ];
  if (
    [dot(x, y), dot(y, z), dot(z, x), length(x) - 1, length(y) - 1, length(z) - 1].every(
      (error: number): boolean => Math.abs(error) <= BASIS_ROUNDOFF,
    )
  )
    return columns;
  const unit: IAutoMovieVector3 = normalize(x);
  const across: IAutoMovieVector3 = addScaled(y, unit, -dot(y, unit));
  // Two columns along one line leave the turn about it open.
  if (length(across) <= BASIS_ROUNDOFF) return alignedBasis(0, unit);
  const second: IAutoMovieVector3 = normalize(across);
  return [unit, second, cross(unit, second)];
}
