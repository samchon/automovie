import type { IAutoMovieSweepRotation } from "@automovie/interface";

import { readBasisQuaternion } from "../rotation/readBasisQuaternion";
import { writeBasisQuaternionRow } from "./writeBasisQuaternionRow";

/**
 * Write the unit quaternion of the rotation taking `+X`, `+Y`, `+Z` to three
 * finite, right-handed orthonormal columns stored at `xi`, `yi` and `zi`.
 */
export function quaternionRowFromBasis(
  m: ArrayLike<number>,
  xi: number,
  yi: number,
  zi: number,
  out: IAutoMovieSweepRotation.IFromBasisOut,
  oi: number,
): void {
  readBasisQuaternion(
    m[xi]!,
    m[xi + 1]!,
    m[xi + 2]!,
    m[yi]!,
    m[yi + 1]!,
    m[yi + 2]!,
    m[zi]!,
    m[zi + 1]!,
    m[zi + 2]!,
    writeBasisQuaternionRow,
    out,
    oi,
  );
}
