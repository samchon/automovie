/**
 * Cubic smooth maximum over an absolute width: C2, since its correction
 * `w h^3 / 6` meets the plain maximum with zero slope and curvature where the
 * two differ by the width. The quadratic one is only C1, a line in the skin
 * at both edges of its blend.
 */
export function humanHeadMathSoftMax(
  a: number,
  b: number,
  width: number,
): number {
  const h: number = Math.max(width - Math.abs(a - b), 0) / width;
  return Math.max(a, b) + (h * h * h * width) / 6;
}
