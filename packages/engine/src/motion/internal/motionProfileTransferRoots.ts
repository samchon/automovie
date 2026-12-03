/*
 * Adapted from Ruckig commit 14c9814ff00e683daa3877028b422411d2264653,
 * include/ruckig/roots.hpp.
 *
 * MIT License
 *
 * Copyright (c) 2021 Lars Berscheid
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";

export namespace motionProfileTransferRoots {
  export const ROOT_TOLERANCE = 1e-14;

  /** Nonnegative real roots of a cubic, in ascending order. */
  export function cubic(a: number, b: number, c: number, d: number): number[] {
    const roots: number[] = [];

    if (Math.abs(d) < Number.EPSILON) {
      // First solution is x = 0
      addPositiveRoot(roots, 0.0);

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
          addPositiveRoot(roots, -d / c);
        }

      } else {
        // Quadratic equation
        const discriminant = c * c - 4 * b * d;
        if (discriminant >= 0) {
          const inv2b = 1.0 / (2 * b);
          const y = Math.sqrt(discriminant);
          addPositiveRoot(roots, (-c + y) * inv2b);
          addPositiveRoot(roots, (-c - y) * inv2b);
        }
      }

    } else {
      // Cubic equation
      const inva = 1.0 / a;
      const invaa = inva * inva;
      const bb = b * b;
      const bover3a = b * inva / 3;
      const p = (a * c - bb / 3) * invaa;
      const halfq = (2 * bb * b - 9 * a * b * c + 27 * a * a * d) / 54 * invaa * inva;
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
        addPositiveRoot(roots, w - p / (3 * w) - bover3a);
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

        addPositiveRoot(roots, ux - bover3a);
        addPositiveRoot(roots, ux * cos120 - uyi * sin120 - bover3a);
        addPositiveRoot(roots, ux * cos120 + uyi * sin120 - bover3a);
      } else {
        // Sqrt is zero: two real solutions
        const www = -halfq;
        const w = 2 * Math.cbrt(www);

        addPositiveRoot(roots, w - bover3a);
        addPositiveRoot(roots, w * cos120 - bover3a);
      }
    }
    return roots.sort((a, b) => a - b);
  }

  //! Calculate all roots of the monic quartic equation: x^4 + a*x^3 + b*x^2 + c*x + d = 0
  export function quartic(a: number, b: number, c: number, d: number): number[] {
    const roots: number[] = [];

    if (Math.abs(d) < Number.EPSILON) {
      if (Math.abs(c) < Number.EPSILON) {
        addPositiveRoot(roots, 0.0);

        const D = a * a - 4 * b;
        if (Math.abs(D) < Number.EPSILON) {
          addPositiveRoot(roots, -a / 2);
        } else if (D > 0.0) {
          const sqrtD = Math.sqrt(D);
          addPositiveRoot(roots, (-a - sqrtD) / 2);
          addPositiveRoot(roots, (-a + sqrtD) / 2);
        }
        return roots.sort((a, b) => a - b);
      }

      if (Math.abs(a) < Number.EPSILON && Math.abs(b) < Number.EPSILON) {
        addPositiveRoot(roots, 0.0);
        addPositiveRoot(roots, -Math.cbrt(c));
        return roots.sort((a, b) => a - b);
      }
    }

    const a3 = -b;
    const b3 = a * c - 4 * d;
    const c3 = -a * a * d - c * c + 4 * b * d;

    const x3: number[] = [];
    const number_zeroes = solveResolvent(x3, a3, b3, c3);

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
      addPositiveRoot(roots, -p1 / 2);
    } else if (D > 0.0) {
      const sqrtD = Math.sqrt(D);
      addPositiveRoot(roots, (-p1 - sqrtD) / 2);
      addPositiveRoot(roots, (-p1 + sqrtD) / 2);
    }

    D = p2 * p2 - 4 * q2;
    if (Math.abs(D) < eps) {
      addPositiveRoot(roots, -p2 / 2);
    } else if (D > 0.0) {
      const sqrtD = Math.sqrt(D);
      addPositiveRoot(roots, (-p2 - sqrtD) / 2);
      addPositiveRoot(roots, (-p2 + sqrtD) / 2);
    }

    return roots.sort((a, b) => a - b);
  }

  /** Evaluate descending polynomial coefficients in Horner form. */
  export function evaluate(coefficients: readonly number[], x: number): number {
    return coefficients.reduce(
      (value, coefficient) => value * x + coefficient,
      0,
    );
  }

  /** Differentiate descending polynomial coefficients. */
  export function derivative(coefficients: readonly number[]): number[] {
    const degree = coefficients.length - 1;
    return coefficients.slice(0, -1).map((value, i) => (degree - i) * value);
  }

  /** Differentiate a monic polynomial and divide by the original degree. */
  export function monicDerivative(coefficients: readonly number[]): number[] {
    return motionProfileTransferRoots.derivative(coefficients).map(
      (value) => value / (coefficients.length - 1),
    );
  }

  /** Refine an already bracketed isolated real root. */
  export function bracketRoot(
    coefficients: readonly number[],
    low: number,
    high: number,
  ): number {
    const tolerance = Math.max(
      motionProfileTransferRoots.ROOT_TOLERANCE,
      Number.EPSILON * Math.max(Math.abs(low), Math.abs(high)),
    );
    const result = AutoMovieEngineMath.bracketedRootSearch(
      (x) => motionProfileTransferRoots.evaluate(coefficients, x),
      low,
      high,
      tolerance,
      128,
    );
    return result.success ? result.value : NaN;
  }
}

function addPositiveRoot(roots: number[], root: number): void {
  if (root >= 0) roots.push(root);
}

// Solve resolvent equation of corresponding Quartic equation
// The input x must be of length 3
// Number of zeros are returned
function solveResolvent(x: number[], a: number, b: number, c: number): number {
  const cos120 = -0.50;
  const sin120 = 0.8660254037844386;

  a /= 3;
  const a2 = a * a;
  let q = a2 - b / 3;
  const r = (a * (2 * a2 - b) + c) / 2;
  const r2 = r * r;
  const q3 = q * q * q;

  if (r2 < q3) {
    const qsqrt = Math.sqrt(q);
    const t = Math.min(Math.max(r / (q * qsqrt), -1.0), 1.0);
    q = -2 * qsqrt;

    const theta = Math.acos(t) / 3;
    const ux = Math.cos(theta) * q;
    const uyi = Math.sin(theta) * q;
    x[0] = ux - a;
    x[1] = ux * cos120 - uyi * sin120 - a;
    x[2] = ux * cos120 + uyi * sin120 - a;
    return 3;

  } else {
    let A = -Math.cbrt(Math.abs(r) + Math.sqrt(r2 - q3));
    if (r < 0.0) {
      A = -A;
    }
    const B = (0.0 === A ? 0.0 : q / A);

    x[0] = (A + B) - a;
    x[1] = -(A + B) / 2 - a;
    x[2] = Math.sqrt(3) * (A - B) / 2;
    if (Math.abs(x[2]) < Number.EPSILON) {
      x[2] = x[1];
      return 2;
    }

    return 1;
  }
}
