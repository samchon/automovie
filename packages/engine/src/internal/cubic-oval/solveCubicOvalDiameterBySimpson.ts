import { measureCubicOvalPerimeterBySimpson } from "./measureCubicOvalPerimeterBySimpson";

/**
 * Resolve the second diameter from a girth and a fixed first diameter by at
 * most 64 bisections of the Simpson perimeter, stopping when the bracket
 * cannot refine in binary64.
 */
export function solveCubicOvalDiameterBySimpson(
  girthMm: number,
  breadthMm: number,
): number {
  if (breadthMm <= 0 || girthMm <= 2 * breadthMm)
    throw new Error("Girth must exceed the collapsed section perimeter");
  let low: number = 0;
  let high: number = girthMm / 2;
  for (let i: number = 0; i < 64; i++) {
    const mid: number = (low + high) / 2;
    if (mid === low || mid === high) break;
    if (measureCubicOvalPerimeterBySimpson(breadthMm, mid) < girthMm) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}
