import { addPositiveMotionTransferRoot } from "./addPositiveMotionTransferRoot";
import { solveMotionTransferResolvent } from "./solveMotionTransferResolvent";

//! Calculate all roots of the monic quartic equation: x^4 + a*x^3 + b*x^2 + c*x + d = 0
export function solveMotionTransferQuartic(
  a: number,
  b: number,
  c: number,
  d: number,
): number[] {
  const roots: number[] = [];

  if (Math.abs(d) < Number.EPSILON) {
    if (Math.abs(c) < Number.EPSILON) {
      addPositiveMotionTransferRoot(roots, 0.0);

      const D = a * a - 4 * b;
      if (Math.abs(D) < Number.EPSILON) {
        addPositiveMotionTransferRoot(roots, -a / 2);
      } else if (D > 0.0) {
        const sqrtD = Math.sqrt(D);
        addPositiveMotionTransferRoot(roots, (-a - sqrtD) / 2);
        addPositiveMotionTransferRoot(roots, (-a + sqrtD) / 2);
      }
      return roots.sort((a, b) => a - b);
    }

    if (Math.abs(a) < Number.EPSILON && Math.abs(b) < Number.EPSILON) {
      addPositiveMotionTransferRoot(roots, 0.0);
      addPositiveMotionTransferRoot(roots, -Math.cbrt(c));
      return roots.sort((a, b) => a - b);
    }
  }

  const a3 = -b;
  const b3 = a * c - 4 * d;
  const c3 = -a * a * d - c * c + 4 * b * d;

  const x3: number[] = [];
  const number_zeroes = solveMotionTransferResolvent(x3, a3, b3, c3);

  let y = x3[0];
  // Choosing Y with maximal absolute value.
  if (number_zeroes !== 1) {
    if (Math.abs(x3[1]) > Math.abs(y)) {
      y = x3[1];
    }
    if (Math.abs(x3[2]) > Math.abs(y)) {
      y = x3[2];
    }
  }

  let q1: number;
  let q2: number;
  let p1: number;
  let p2: number;

  let D = y * y - 4 * d;
  if (Math.abs(D) < Number.EPSILON) {
    q2 = y / 2;
    q1 = q2;
    D = a * a - 4 * (b - y);
    if (Math.abs(D) < Number.EPSILON) {
      p2 = a / 2;
      p1 = p2;
    } else {
      const sqrtD = Math.sqrt(D);
      p1 = (a + sqrtD) / 2;
      p2 = (a - sqrtD) / 2;
    }
  } else {
    const sqrtD = Math.sqrt(D);
    q1 = (y + sqrtD) / 2;
    q2 = (y - sqrtD) / 2;
    p1 = (a * q1 - c) / (q1 - q2);
    p2 = (c - a * q2) / (q1 - q2);
  }

  const eps = 16 * Number.EPSILON;

  D = p1 * p1 - 4 * q1;
  if (Math.abs(D) < eps) {
    addPositiveMotionTransferRoot(roots, -p1 / 2);
  } else if (D > 0.0) {
    const sqrtD = Math.sqrt(D);
    addPositiveMotionTransferRoot(roots, (-p1 - sqrtD) / 2);
    addPositiveMotionTransferRoot(roots, (-p1 + sqrtD) / 2);
  }

  D = p2 * p2 - 4 * q2;
  if (Math.abs(D) < eps) {
    addPositiveMotionTransferRoot(roots, -p2 / 2);
  } else if (D > 0.0) {
    const sqrtD = Math.sqrt(D);
    addPositiveMotionTransferRoot(roots, (-p2 - sqrtD) / 2);
    addPositiveMotionTransferRoot(roots, (-p2 + sqrtD) / 2);
  }

  return roots.sort((a, b) => a - b);
}
