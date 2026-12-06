/**
 * `s'(theta)`.
 */
export function humanDigitSectionDerivative(theta: number, a: number, c: number): number {
  const s: number = Math.sin(theta);
  const k: number = Math.cos(theta);
  return k + a * (k ** 3 - 2 * s * s * k) + c * (k ** 5 - 4 * s * s * k ** 3);
}
