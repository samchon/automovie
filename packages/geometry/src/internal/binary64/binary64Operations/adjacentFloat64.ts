import { SolverRefusal } from "../../refusal/SolverRefusal";
import { overflowsBinary64 } from "../overflowsBinary64";
import { powBinary64 } from "./powBinary64";

const ADJACENT_UNIT: number = powBinary64(2, -53) * (1 + Number.EPSILON);
const NORMAL_THRESHOLD: number = powBinary64(2, -969);
// Reused synchronous 8-byte word scratch for subnormal/extreme bit stepping
// (no callbacks; completely overwritten on every subnormal call).
const WORD_VIEW: DataView = new DataView(new ArrayBuffer(8));

/**
 * Step a finite value one unit in the last place toward positive or negative
 * infinity.
 *
 * Widens a rounded bound outward so it encloses the exact one. Zero steps to
 * the signed smallest subnormal, and the smallest subnormal steps toward zero
 * to a zero of its sign. Throws for an infinite value or a step past
 * `Number.MAX_VALUE`.
 *
 * Normal magnitudes use Rump, Zimmermann, Boldo & Melquiond (2009) Algorithm 2
 * / Theorem 2.3 (`value + signedUnit * |value|`, zero allocation, exact at
 * binade boundaries); subnormal and tiny magnitudes step the IEEE-754 word via
 * a reused 8-byte `DataView` (double-bits 02e179f4, `double.js`).
 */
export function adjacentFloat64(value: number, upper: boolean): number {
  // A rounded operand that already overflowed has no adjacent finite value.
  if (overflowsBinary64(value))
    throw new SolverRefusal("nonfinite", "Adjacent binary64 needs a representable value.");
  if (value === 0) return upper ? Number.MIN_VALUE : -Number.MIN_VALUE;
  const magnitude: number = Math.abs(value);
  if (magnitude >= NORMAL_THRESHOLD) {
    const result: number =
      value + (upper ? ADJACENT_UNIT : -ADJACENT_UNIT) * magnitude;
    if (overflowsBinary64(result))
      throw new SolverRefusal(
        "nonfinite",
        "Adjacent binary64 beyond the largest finite magnitude is an overflowing infinity.",
      );
    return result;
  }
  WORD_VIEW.setFloat64(0, value);
  const high: number = WORD_VIEW.getUint32(0);
  const low: number = WORD_VIEW.getUint32(4);
  if (value > 0 === upper) {
    WORD_VIEW.setUint32(0, high + (low === 0xffffffff ? 1 : 0));
    WORD_VIEW.setUint32(4, low + 1);
  } else {
    WORD_VIEW.setUint32(0, high - (low === 0 ? 1 : 0));
    WORD_VIEW.setUint32(4, low - 1);
  }
  const result: number = WORD_VIEW.getFloat64(0);
  if (overflowsBinary64(result))
    throw new SolverRefusal(
      "nonfinite",
      "Adjacent binary64 beyond the largest finite magnitude is an overflowing infinity.",
    );
  return result;
}
