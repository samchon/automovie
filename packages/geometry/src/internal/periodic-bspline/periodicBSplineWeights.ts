/**
 * Read the uniform cubic B-spline weights of P_{i-1} .. P_{i+2} at `f`, or
 * their derivative of `order` in `f`.
 */
export function periodicBSplineWeights(
  f: number,
  order: 0 | 1 | 2 = 0,
): number[] {
  const g: number = 1 - f;
  if (order === 2) return [g, 3 * f - 2, 1 - 3 * f, f];
  if (order === 1)
    return [
      -(g * g) / 2,
      (3 * f * f - 4 * f) / 2,
      (-3 * f * f + 2 * f + 1) / 2,
      (f * f) / 2,
    ];
  return [
    (g * g * g) / 6,
    (3 * f * f * f - 6 * f * f + 4) / 6,
    (-3 * f * f * f + 3 * f * f + 3 * f + 1) / 6,
    (f * f * f) / 6,
  ];
}
