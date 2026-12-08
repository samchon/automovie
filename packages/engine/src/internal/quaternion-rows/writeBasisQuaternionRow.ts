import type { IAutoMovieSweepRotation } from "@automovie/interface";

import { normalizeQuaternionRow } from "./normalizeQuaternionRow";

/** Write and normalize the completed X/Y/Z/W components at the offset. */
export function writeBasisQuaternionRow(
  x: number,
  y: number,
  z: number,
  w: number,
  out: IAutoMovieSweepRotation.IFromBasisOut,
  oi: number,
): void {
  out[oi + 3] = w;
  out[oi] = x;
  out[oi + 1] = y;
  out[oi + 2] = z;
  normalizeQuaternionRow(out, oi);
}
