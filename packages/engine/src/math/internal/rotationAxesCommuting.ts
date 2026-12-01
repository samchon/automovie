import type { IAutoMovieVector3 } from "@automovie/interface";

import { determinantMatrix3Math } from "./determinantMatrix3Math";

/*
 * Outside the first chart, only an exact zero cross admits an axial rate. The
 * existing determinant owner sums products of the input doubles exactly when
 * cancellation is uncertain. For these finite matrices its only throw is an
 * unrepresentable nonzero magnitude, which also means not commuting.
 */
export function rotationAxesCommuting(
  r: IAutoMovieVector3,
  v: IAutoMovieVector3,
): boolean {
  try {
    return (
      determinantMatrix3Math([r.y, r.z, 0, v.y, v.z, 0, 0, 0, 1]) === 0 &&
      determinantMatrix3Math([r.z, r.x, 0, v.z, v.x, 0, 0, 0, 1]) === 0 &&
      determinantMatrix3Math([r.x, r.y, 0, v.x, v.y, 0, 0, 0, 1]) === 0
    );
  } catch {
    return false;
  }
}
