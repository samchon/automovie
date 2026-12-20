import type {
  IAutoMovieOrientSweep,
  IAutoMovieSweepOrientation,
} from "@automovie/interface";

import { conjugateQuaternionRow } from "../quaternion-rows/conjugateQuaternionRow";
import { multiplyQuaternionRows } from "../quaternion-rows/multiplyQuaternionRows";
import { normalizeQuaternionRow } from "../quaternion-rows/normalizeQuaternionRow";
import { quaternionRowFromBasis } from "../quaternion-rows/quaternionRowFromBasis";
import { rotateVectorByQuaternionRow } from "../quaternion-rows/rotateVectorByQuaternionRow";
import { searchSorted } from "../sorted-search/searchSorted";

/** Prepare in-place station rotations for the sweep's section planes. */
export function orientSweep(
  props: IAutoMovieOrientSweep.IProps,
): IAutoMovieSweepOrientation {
  const { transport, knots, fixed } = props;
  const count: number = knots.length;
  const rotations: Float64Array = new Float64Array(4 * count);
  const given: Uint8Array = new Uint8Array(count);
  const offsets: Float64Array = new Float64Array(4 * count);
  // the first frame for the fixed orientation; scratch holds a carried frame and quaternions in turn
  const first: Float64Array = new Float64Array(12);
  const scratch: Float64Array = new Float64Array(28);
  let turned: boolean = false;

  function carried(u: number, out: Float64Array, at: number): void {
    transport.frame(u, out, at);
    if (fixed) for (let a: number = 3; a < 12; ++a) out[at + a] = first[a]!;
  }
  function update(): void {
    if (fixed) transport.frame(0, first, 0);
    turned = false;
    for (let k: number = 0; k < count; ++k) {
      const o: number = 4 * k;
      if (given[k] === 0) {
        offsets[o] = 0;
        offsets[o + 1] = 0;
        offsets[o + 2] = 0;
        offsets[o + 3] = 1;
        continue;
      }
      turned = true;
      carried(knots[k]!, scratch, 0);
      quaternionRowFromBasis(scratch, 3, 6, 9, scratch, 12);
      conjugateQuaternionRow(scratch, 12, scratch, 12);
      for (let a: number = 0; a < 4; ++a) scratch[16 + a] = rotations[o + a]!;
      normalizeQuaternionRow(scratch, 16);
      multiplyQuaternionRows(scratch, 12, scratch, 16, offsets, o);
      normalizeQuaternionRow(offsets, o);
    }
  }
  // the interpolated turn at u, written at scratch[16]
  function offset(u: number): void {
    const last: number = count - 1;
    if (u <= knots[0]! || u >= knots[last]!) {
      const k: number = u <= knots[0]! ? 0 : last;
      for (let a: number = 0; a < 4; ++a) scratch[16 + a] = offsets[4 * k + a]!;
      return;
    }
    const k: number = searchSorted(knots, u, "left") - 1;
    const t: number = (u - knots[k]!) / (knots[k + 1]! - knots[k]!);
    const a: number = 4 * k;
    const b: number = 4 * (k + 1);
    const dot: number =
      offsets[a]! * offsets[b]! +
      offsets[a + 1]! * offsets[b + 1]! +
      offsets[a + 2]! * offsets[b + 2]! +
      offsets[a + 3]! * offsets[b + 3]!;
    const sign: number = dot < 0 ? -1 : 1;
    for (let c: number = 0; c < 4; ++c)
      scratch[16 + c] =
        offsets[a + c]! + (sign * offsets[b + c]! - offsets[a + c]!) * t;
    normalizeQuaternionRow(scratch, 16);
  }
  function frame(input: number, out: Float64Array, at: number): void {
    const u: number = Math.min(1, Math.max(0, input));
    carried(u, out, at);
    if (!turned) return;
    quaternionRowFromBasis(out, at + 3, at + 6, at + 9, scratch, 12);
    offset(u);
    multiplyQuaternionRows(scratch, 12, scratch, 16, scratch, 20);
    // the turned plane's axes are the rotation's columns
    for (let axis: number = 0; axis < 3; ++axis) {
      scratch[24] = axis === 0 ? 1 : 0;
      scratch[25] = axis === 1 ? 1 : 0;
      scratch[26] = axis === 2 ? 1 : 0;
      rotateVectorByQuaternionRow(
        scratch,
        20,
        scratch,
        24,
        out,
        at + 3 + 3 * axis,
      );
    }
  }
  return { rotations, given, update, frame };
}
