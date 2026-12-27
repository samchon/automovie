import type { IQuaternionRowTarget } from "./IQuaternionRowTarget";
import { normalizeQuaternionRow } from "./normalizeQuaternionRow";

/**
 * Write the unit rotation between the first `weights.length` rows, by their positive
 * weights.
 *
 * It is the normalized sum of the rows, each with the sign on whose side the first row
 * lies, so that the sum never vanishes. Between two rows of equal weight it is the middle
 * of the shorter arc.
 */
export function blendQuaternionRows(
  rows: ArrayLike<number>,
  weights: ArrayLike<number>,
  out: IQuaternionRowTarget,
  oi: number,
): void {
  let x: number = 0;
  let y: number = 0;
  let z: number = 0;
  let w: number = 0;
  for (let k: number = 0; k < weights.length; ++k) {
    const i: number = 4 * k;
    const cos: number =
      rows[0]! * rows[i]! +
        rows[1]! * rows[i +
        1]! +
        rows[2]! * rows[i +
        2]! +
        rows[3]! * rows[i +
        3]!;
    const share: number = cos < 0 ? -weights[k]! : weights[k]!;
    x += share * rows[i]!;
    y += share * rows[i + 1]!;
    z += share * rows[i + 2]!;
    w += share * rows[i + 3]!;
  }
  out[oi] = x;
  out[oi + 1] = y;
  out[oi + 2] = z;
  out[oi + 3] = w;
  normalizeQuaternionRow(out, oi);
}
