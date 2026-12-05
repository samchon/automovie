import type { IQuadrupedPelvisHip } from "./IQuadrupedPelvisHip";
import { QUADRUPED_PELVIS_RANGE } from "./QUADRUPED_PELVIS_RANGE";
import { QUADRUPED_PELVIS_STEPS } from "./QUADRUPED_PELVIS_STEPS";
import { lowestQuadrupedPelvis } from "./lowestQuadrupedPelvis";

/**
 * The turn maximising the hinds' joint bound, by golden-section search over
 * the range.
 */
export function searchQuadrupedPelvis(hips: readonly IQuadrupedPelvisHip[], margin: number): number {
  const half: number = (QUADRUPED_PELVIS_RANGE * Math.PI) / 360;
  const ratio: number = (Math.sqrt(5) - 1) / 2;
  let a: number = -half;
  let b: number = half;
  for (let k: number = 0; k < QUADRUPED_PELVIS_STEPS; k++) {
    const c: number = b - ratio * (b - a);
    const d: number = a + ratio * (b - a);
    if (lowestQuadrupedPelvis(hips, c, margin, true) < lowestQuadrupedPelvis(hips, d, margin, true)) a = c;
    else b = d;
  }
  return (a + b) / 2;
}
