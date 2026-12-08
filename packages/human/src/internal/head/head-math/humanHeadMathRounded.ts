/**
 * Signed distance of the intersection of two regions given by signed
 * distances, its edge rounded at a radius: exact for two planes.
 */
export function humanHeadMathRounded(a: number, b: number, r: number): number {
  return (
    Math.min(-r, Math.max(a, b)) +
    Math.hypot(Math.max(a + r, 0), Math.max(b + r, 0))
  );
}
