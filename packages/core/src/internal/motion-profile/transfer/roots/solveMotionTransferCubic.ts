import { addPositiveMotionTransferRoot } from "./addPositiveMotionTransferRoot";

/** Nonnegative real roots of a cubic, in ascending order. */
export function solveMotionTransferCubic(
  a: number,
  b: number,
  c: number,
  d: number,
): number[] {
  const roots: number[] = [];

  if (Math.abs(d) < Number.EPSILON) {
    // First solution is x = 0
    addPositiveMotionTransferRoot(roots, 0.0);

    // Converting to a quadratic equation
    d = c;
    c = b;
    b = a;
    a = 0.0;
  }

  if (Math.abs(a) < Number.EPSILON) {
    if (Math.abs(b) < Number.EPSILON) {
      // Linear equation
      if (Math.abs(c) > Number.EPSILON) {
        addPositiveMotionTransferRoot(roots, -d / c);
      }

    } else {
      // Quadratic equation
      const discriminant = c * c - 4 * b * d;
      if (discriminant >= 0) {
        const inv2b = 1.0 / (2 * b);
        const y = Math.sqrt(discriminant);
        addPositiveMotionTransferRoot(roots, (-c + y) * inv2b);
        addPositiveMotionTransferRoot(roots, (-c - y) * inv2b);
      }
    }

  } else {
    // Cubic equation
    const inva = 1.0 / a;
    const invaa = inva * inva;
    const bb = b * b;
    const bover3a = b * inva / 3;
    const p = (a * c - bb / 3) * invaa;
    const halfq = (2 * bb * b - 9 * a * b * c +
      27 * a * a * d) / 54 *
      invaa *
      inva;
    const yy = p * p * p / 27 + halfq * halfq;

    const cos120 = -0.50;
    const sin120 = 0.8660254037844386;

    if (yy > Number.EPSILON) {
      // Sqrt is positive: one real solution
      const y = Math.sqrt(yy);
      const uuu = -halfq + y;
      const vvv = -halfq - y;
      const www = Math.abs(uuu) > Math.abs(vvv) ? uuu : vvv;
      const w = Math.cbrt(www);
      addPositiveMotionTransferRoot(roots, w - p / (3 * w) - bover3a);
    } else if (yy < -Number.EPSILON) {
      // Sqrt is negative: three real solutions
      const x = -halfq;
      const y = Math.sqrt(-yy);
      let theta: number;
      let r: number;

      // Convert to polar form
      if (Math.abs(x) > Number.EPSILON) {
        theta = (x > 0.0) ? Math.atan(y / x) : (Math.atan(y / x) + Math.PI);
        r = Math.sqrt(x * x - yy);
      } else {
        // Vertical line
        theta = Math.PI / 2;
        r = y;
      }
      // Calculate cube root
      theta /= 3;
      r = 2 * Math.cbrt(r);
      // Convert to complex coordinate
      const ux = Math.cos(theta) * r;
      const uyi = Math.sin(theta) * r;

      addPositiveMotionTransferRoot(roots, ux - bover3a);
      addPositiveMotionTransferRoot(
        roots,
        ux * cos120 - uyi * sin120 - bover3a,
      );
      addPositiveMotionTransferRoot(
        roots,
        ux * cos120 + uyi * sin120 - bover3a,
      );
    } else {
      // Sqrt is zero: two real solutions
      const www = -halfq;
      const w = 2 * Math.cbrt(www);

      addPositiveMotionTransferRoot(roots, w - bover3a);
      addPositiveMotionTransferRoot(roots, w * cos120 - bover3a);
    }
  }
  return roots.sort((a, b) => a - b);
}
