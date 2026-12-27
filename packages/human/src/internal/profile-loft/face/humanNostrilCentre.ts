/** ESTIMATE: above the opening the passage moves this far medially per millimetre. */
const LEAN: number = 0.15;

/** Left position of the passage centre at an outward distance from the tilted opening, in millimetres. */
export function humanNostrilCentre(left: number, out: number): number {
  return left + LEAN * Math.min(0, out);
}
