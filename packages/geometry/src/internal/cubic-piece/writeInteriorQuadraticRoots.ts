import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { binary64SumProductsSign } from "../binary64/binary64SumProductsSign";
import { shewchukTwoProduct } from "../binary64/shewchuk/shewchukTwoProduct";

const DISCRIMINANT_UNDERFLOW_GUARD: number = powerOfTwo(-960);
// Reused synchronous scratch buffers (no callbacks; overwritten on every call).
const WORD_VIEW: DataView = new DataView(new ArrayBuffer(8));
const PROD_1: Float64Array = new Float64Array(2);
const PROD_2: Float64Array = new Float64Array(2);

/**
 * Write the distinct real roots of `a t^2 + b t + c = 0` strictly inside
 * `(0, 1)` into `out[0..count-1]` in ascending order without heap allocations.
 *
 * Uses exact power-of-two coefficient scaling, cancellation-free Citardauq
 * pairing (`q = -(b + sgn(b) sqrt(D)) / 2`), and exact `binary64SumProductsSign`
 * / `shewchukTwoProduct` fallback near double roots, matching
 * `interiorQuadraticRoots`.
 */
export function writeInteriorQuadraticRoots(
  a: number,
  b: number,
  c: number,
  out: Float64Array,
): 0 | 1 | 2 {
  const absA: number = Math.abs(a);
  const absB: number = Math.abs(b);
  const absC: number = Math.abs(c);
  const maxMag: number = Math.max(absA, absB, absC);
  if (maxMag === 0) return 0;

  if (a === 0) {
    if (b === 0) return 0;
    const root: number = -c / b;
    if (root > 0 && root < 1) {
      out[0] = root;
      return 1;
    }
    return 0;
  }

  const maxExp: number = binary64Exponent(maxMag);
  const aExp: number = absA === maxMag ? maxExp : binary64Exponent(absA);
  const shift: number = Math.max(-1023, Math.min(maxExp, aExp + 900));
  const scale: number = powerOfTwo(-shift);
  const sa: number = a * scale;
  const sb: number = b * scale;
  const sc: number = c * scale;

  const bb: number = sb * sb;
  const fourAc: number = 4 * sa * sc;
  const magSum: number = Math.abs(bb) + Math.abs(fourAc);
  // Defer subtraction to the exact fallback when either product overflows.
  let discriminant: number = magSum === Infinity ? 0 : bb - fourAc;

  if (
    Math.abs(discriminant) <= 16 * Number.EPSILON * magSum ||
    magSum < DISCRIMINANT_UNDERFLOW_GUARD
  ) {
    const exactSign: -1 | 0 | 1 | undefined = binary64SumProductsSign([
      [sb, sb],
      [-4, sa, sc],
    ]);
    if (exactSign === undefined || exactSign < 0) return 0;
    if (exactSign === 0) {
      const root: number = -sb / (2 * sa);
      if (root > 0 && root < 1) {
        out[0] = root;
        return 1;
      }
      return 0;
    }
    shewchukTwoProduct(sb, sb, PROD_1);
    shewchukTwoProduct(4 * sa, sc, PROD_2);
    discriminant = PROD_1[1]! - PROD_2[1]! + (PROD_1[0]! - PROD_2[0]!);
    discriminant = discriminant > 0 ? discriminant : Number.MIN_VALUE;
  } else if (discriminant < 0) {
    return 0;
  } else if (discriminant === 0) {
    const root: number = -sb / (2 * sa);
    if (root > 0 && root < 1) {
      out[0] = root;
      return 1;
    }
    return 0;
  }

  const q: number = -(sb + (sb >= 0 ? 1 : -1) * Math.sqrt(discriminant)) / 2;
  const r0: number = q / sa;
  const r1: number = sc / q;
  const keep0: boolean = r0 > 0 && r0 < 1;
  const keep1: boolean = r1 > 0 && r1 < 1;
  if (keep0 && keep1) {
    if (r0 <= r1) {
      out[0] = r0;
      out[1] = r1;
    } else {
      out[0] = r1;
      out[1] = r0;
    }
    return 2;
  }
  if (keep0) {
    out[0] = r0;
    return 1;
  }
  if (keep1) {
    out[0] = r1;
    return 1;
  }
  return 0;
}

function binary64Exponent(nonNegativeFinite: number): number {
  if (nonNegativeFinite === 0) return -1074;
  WORD_VIEW.setFloat64(0, nonNegativeFinite, false);
  const biased: number = (WORD_VIEW.getUint32(0, false) >>> 20) & 0x7ff;
  return biased === 0 ? -1074 : biased - 1075;
}
