import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { binary64SumProductsSign } from "../binary64/binary64SumProductsSign";
import { shewchukTwoProduct } from "../binary64/shewchuk/shewchukTwoProduct";

const DISCRIMINANT_UNDERFLOW_GUARD: number = powerOfTwo(-960);
// Reused synchronous 8-byte word scratch for IEEE-754 exponent extraction
// (no callbacks; completely overwritten on every call).
const WORD_VIEW: DataView = new DataView(new ArrayBuffer(8));

/**
 * Extract the exact binary64 dyadic exponent (`-1074` for zero/subnormals,
 * `biased - 1075` for normals) from the high 11 IEEE-754 exponent bits using
 * explicit big-endian byte order.
 */
function binary64Exponent(nonNegativeFinite: number): number {
  if (nonNegativeFinite === 0) return -1074;
  WORD_VIEW.setFloat64(0, nonNegativeFinite, false);
  const biased: number = (WORD_VIEW.getUint32(0, false) >>> 20) & 0x7ff;
  return biased === 0 ? -1074 : biased - 1075;
}

/**
 * The real roots of `a t^2 + b t + c`, by the cancellation-free formula with
 * exact power-of-two coefficient scaling and compensated discriminant, each
 * distinct root once.
 *
 * Ported from Jolt Physics 879106b `Jolt/Math/FindRoot.h` `FindRoot` (MIT),
 * after Numerical Recipes in C §5.6: `q = -(b + sgn(b) sqrt(D)) / 2` gives the
 * roots `q / a` and `c / q` without subtracting nearly equal numbers. A zero
 * discriminant yields the double root `-b / (2a)` once, as `FindRoot` returns
 * one root where `q` vanishes. A constant polynomial has no isolated root.
 *
 * Rescaling `(a, b, c)` by an exact power of two prevents intermediate
 * overflow (`× 2^+600`) and underflow (`× 2^-600`), while exact TwoProduct /
 * `binary64SumProductsSign` resolves discriminants within 1 ULP of a double root.
 *
 * @reference [Jolt Physics](https://github.com/jrouwe/JoltPhysics): the roots without
 * cancellation
 */
export function quadraticRoots(a: number, b: number, c: number): number[] {
  if (a === 0) return b === 0 ? [] : [-c / b];
  if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(c))
    return [];

  // Exact power-of-two scaling keeps the largest coefficient in [1, 2) without
  // altering any mantissa bits or allowing `a` to underflow to zero.
  const absA: number = Math.abs(a);
  const maxMag: number = Math.max(absA, Math.abs(b), Math.abs(c));
  const maxExp: number = binary64Exponent(maxMag);
  const aExp: number = absA === maxMag ? maxExp : binary64Exponent(absA);
  const shift: number = Math.max(-1023, Math.min(maxExp, aExp + 900));
  const scale: number = powerOfTwo(-shift);
  const sa: number = a * scale;
  const sb: number = b * scale;
  const sc: number = c * scale;

  // Fast discriminant check; fall back to exact sign & TwoProduct when close to 0 or extreme.
  const bb: number = sb * sb;
  const fourAc: number = 4 * sa * sc;
  let discriminant: number = bb - fourAc;
  const magSum: number = Math.abs(bb) + Math.abs(fourAc);

  if (
    !Number.isFinite(discriminant) ||
    Math.abs(discriminant) <= 16 * Number.EPSILON * magSum ||
    magSum < DISCRIMINANT_UNDERFLOW_GUARD
  ) {
    const exactSign: -1 | 0 | 1 | undefined = binary64SumProductsSign([
      [sb, sb],
      [-4, sa, sc],
    ]);
    if (exactSign === undefined || exactSign < 0) return [];
    if (exactSign === 0) return [-sb / (2 * sa)];
    const p1: Float64Array = new Float64Array(2);
    const p2: Float64Array = new Float64Array(2);
    shewchukTwoProduct(sb, sb, p1);
    shewchukTwoProduct(4 * sa, sc, p2);
    discriminant = p1[1]! - p2[1]! + (p1[0]! - p2[0]!);
    if (!(discriminant > 0)) discriminant = Number.MIN_VALUE;
  } else if (discriminant < 0) {
    return [];
  } else if (discriminant === 0) {
    return [-sb / (2 * sa)];
  }

  const q: number = -(sb + (sb >= 0 ? 1 : -1) * Math.sqrt(discriminant)) / 2;
  return [q / sa, sc / q];
}
