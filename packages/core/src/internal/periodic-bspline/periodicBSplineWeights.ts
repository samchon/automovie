/** Read uniform cubic B-spline weights of P_{i-1} .. P_{i+2} at `f`. */
export function periodicBSplineWeights(f: number): number[] {
  const g: number = 1 - f;
  return [
    (g * g * g) / 6,
    (3 * f * f * f - 6 * f * f + 4) / 6,
    (-3 * f * f * f + 3 * f * f + 3 * f + 1) / 6,
    (f * f * f) / 6,
  ];
}
