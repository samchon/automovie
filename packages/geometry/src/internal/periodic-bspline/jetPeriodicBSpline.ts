import { constructionPhase } from "../scalar-arithmetic/scalarArithmetic/constructionPhase";

/**
 * Evaluate a closed uniform periodic cubic B-spline with its first and second
 * phase derivatives, the second scaled by `(N / 2pi)^2`.
 */
export function jetPeriodicBSpline(
  coefficients: readonly number[],
  count: number,
  t: number,
): [number, number, number, number, number, number] {
  const u: number = constructionPhase(t / (2 * Math.PI), 1) * count;
  const i: number = Math.min(count - 1, Math.floor(u));
  const f: number = u - i;
  const g: number = 1 - f;

  // The weights of `periodicBSplineWeights` and their first and second derivatives, written out for
  // speed, so that no array is made per reading.
  const w0: number = (g * g * g) / 6;
  const w1: number = (3 * f * f * f - 6 * f * f + 4) / 6;
  const w2: number = (-3 * f * f * f + 3 * f * f + 3 * f + 1) / 6;
  const w3: number = (f * f * f) / 6;
  const d0: number = -(g * g) / 2;
  const d1: number = (3 * f * f - 4 * f) / 2;
  const d2: number = (-3 * f * f + 2 * f + 1) / 2;
  const d3: number = (f * f) / 2;
  const e0: number = g;
  const e1: number = 3 * f - 2;
  const e2: number = 1 - 3 * f;
  const e3: number = f;
  const j0: number = (i - 1 + count) % count;
  const j1: number = i % count;
  const j2: number = (i + 1) % count;
  const j3: number = (i + 2) % count;
  const c: readonly number[] = coefficients;
  const x0: number = c[j0]!;
  const x1: number = c[j1]!;
  const x2: number = c[j2]!;
  const x3: number = c[j3]!;
  const z0: number = c[count + j0]!;
  const z1: number = c[count + j1]!;
  const z2: number = c[count + j2]!;
  const z3: number = c[count + j3]!;
  const scale: number = count / (2 * Math.PI);
  const scale2: number = scale * scale;
  return [
    w0 * x0 + w1 * x1 + w2 * x2 + w3 * x3,
    w0 * z0 + w1 * z1 + w2 * z2 + w3 * z3,
    (d0 * x0 + d1 * x1 + d2 * x2 + d3 * x3) * scale,
    (d0 * z0 + d1 * z1 + d2 * z2 + d3 * z3) * scale,
    (e0 * x0 + e1 * x1 + e2 * x2 + e3 * x3) * scale2,
    (e0 * z0 + e1 * z1 + e2 * z2 + e3 * z3) * scale2,
  ];
}
