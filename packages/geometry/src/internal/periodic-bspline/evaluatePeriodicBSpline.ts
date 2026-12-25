import { constructionPhase } from "../scalar-arithmetic/scalarArithmetic/constructionPhase";

/**
 * Evaluate a closed uniform periodic cubic B-spline of `count` control points
 * `[x_0 .. x_{N-1}, z_0 .. z_{N-1}]` and its phase derivative at phase `t`.
 */
export function evaluatePeriodicBSpline(
  coefficients: readonly number[],
  count: number,
  t: number,
): [number, number, number, number] {
  const u: number = constructionPhase(t / (2 * Math.PI), 1) * count;
  const i: number = Math.min(count - 1, Math.floor(u));
  const f: number = u - i;
  const g: number = 1 - f;

  // The weights of `periodicBSplineWeights` and their derivatives, written out for speed, so that
  // no array is made per reading.
  const w0: number = (g * g * g) / 6;
  const w1: number = (3 * f * f * f - 6 * f * f + 4) / 6;
  const w2: number = (-3 * f * f * f + 3 * f * f + 3 * f + 1) / 6;
  const w3: number = (f * f * f) / 6;
  const d0: number = -(g * g) / 2;
  const d1: number = (3 * f * f - 4 * f) / 2;
  const d2: number = (-3 * f * f + 2 * f + 1) / 2;
  const d3: number = (f * f) / 2;
  const j0: number = (i - 1 + count) % count;
  const j1: number = i % count;
  const j2: number = (i + 1) % count;
  const j3: number = (i + 2) % count;
  const c: readonly number[] = coefficients;

  // Chain rule: du/dt = N / 2pi.
  const scale: number = count / (2 * Math.PI);
  return [
    w0 * c[j0]! + w1 * c[j1]! + w2 * c[j2]! + w3 * c[j3]!,
    w0 * c[count + j0]! +
      w1 * c[count + j1]! +
      w2 * c[count + j2]! +
      w3 * c[count + j3]!,
    (d0 * c[j0]! + d1 * c[j1]! + d2 * c[j2]! + d3 * c[j3]!) * scale,
    (d0 * c[count + j0]! +
      d1 * c[count + j1]! +
      d2 * c[count + j2]! +
      d3 * c[count + j3]!) *
      scale,
  ];
}
