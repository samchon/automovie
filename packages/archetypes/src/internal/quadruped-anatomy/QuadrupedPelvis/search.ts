import type { IHip } from "./IHip";
import { RANGE } from "./RANGE";
import { STEPS } from "./STEPS";
import { lowest } from "./lowest";

/**
 * The turn maximising the hinds' joint bound, by golden-section search over
 * the range.
 */
export function search(hips: readonly IHip[], margin: number): number {
  const half: number = (RANGE * Math.PI) / 360;
  const ratio: number = (Math.sqrt(5) - 1) / 2;
  let a: number = -half;
  let b: number = half;
  for (let k: number = 0; k < STEPS; k++) {
    const c: number = b - ratio * (b - a);
    const d: number = a + ratio * (b - a);
    if (lowest(hips, c, margin, true) < lowest(hips, d, margin, true)) a = c;
    else b = d;
  }
  return (a + b) / 2;
}
