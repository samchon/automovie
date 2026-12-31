import type { IAutoMovieOrientSweep } from "../../geometry/sweep/IAutoMovieOrientSweep";
import type { IAutoMovieSweepOrientation } from "../../geometry/sweep/IAutoMovieSweepOrientation";
import { conjugateQuaternionRow } from "../quaternion-rows/conjugateQuaternionRow";
import { multiplyQuaternionRows } from "../quaternion-rows/multiplyQuaternionRows";
import { normalizeQuaternionRow } from "../quaternion-rows/normalizeQuaternionRow";
import { quaternionRowFromBasis } from "../quaternion-rows/quaternionRowFromBasis";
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
  const scratch: Float64Array = new Float64Array(24);
  let turned: boolean = false;

  function carried(u: number, out: Float64Array, at: number): void {
    if (!fixed) return transport.frame(u, out, at);
    transport.point(u, out, at);
    for (let a: number = 3; a < 12; ++a) out[at + a] = first[a]!;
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
      // Only the basis enters the relative turn. All fixed stations share its inverse.
      if (!fixed || !turned) {
        if (!fixed) transport.frame(knots[k]!, scratch, 0);
        quaternionRowFromBasis(fixed ? first : scratch, 3, 6, 9, scratch, 12);
        // A fixed basis never needs the moving-frame slots. Keep its forward
        // quaternion there so every later probe can use the same conversion.
        if (fixed)
          for (let a: number = 0; a < 4; ++a) scratch[a] = scratch[12 + a]!;
        conjugateQuaternionRow(scratch, 12, scratch, 12);
      }
      turned = true;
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
    if (u === knots[k + 1]!) {
      for (let c: number = 0; c < 4; ++c) scratch[16 + c] = offsets[4 * (k + 1) + c]!;
      return;
    }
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
    if (!fixed) quaternionRowFromBasis(out, at + 3, at + 6, at + 9, scratch, 12);
    offset(u);
    multiplyQuaternionRows(scratch, fixed ? 0 : 12, scratch, 16, scratch, 20);
    // the turned plane's axes are the rotation's columns
    const qx: number = scratch[20]!;
    const qy: number = scratch[21]!;
    const qz: number = scratch[22]!;
    const qw: number = scratch[23]!;
    const ty0: number = 2 * qz;
    const tz0: number = -2 * qy;
    out[at + 3] = 1 + (qy * tz0 - qz * ty0);
    out[at + 4] = qw * ty0 - qx * tz0;
    out[at + 5] = qw * tz0 + qx * ty0;
    const tx1: number = -2 * qz;
    const tz1: number = 2 * qx;
    out[at + 6] = qw * tx1 + qy * tz1;
    out[at + 7] = 1 + (qz * tx1 - qx * tz1);
    out[at + 8] = qw * tz1 - qy * tx1;
    const tx2: number = 2 * qy;
    const ty2: number = -2 * qx;
    out[at + 9] = qw * tx2 - qz * ty2;
    out[at + 10] = qw * ty2 + qz * tx2;
    out[at + 11] = 1 + (qx * ty2 - qy * tx2);
  }
  return { rotations, given, update, frame };
}
