/*
 * Stable positive quadratic root in a ratio no greater than one; the result
 * is the first-half native parameter.
 */
export function half(ratio: number, w: number): number {
  const q: number = w * (1 - ratio);
  const u: number = ratio / (q + Math.hypot(q, Math.sqrt(ratio)));
  return u / (1 + u);
}
