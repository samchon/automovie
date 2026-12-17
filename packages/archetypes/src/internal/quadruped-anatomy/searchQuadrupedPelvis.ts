import type { IQuadrupedPelvisHip } from "./IQuadrupedPelvisHip";
import { QUADRUPED_PELVIS_RANGE } from "./QUADRUPED_PELVIS_RANGE";
import { QUADRUPED_PELVIS_STEPS } from "./QUADRUPED_PELVIS_STEPS";
import { lowestQuadrupedPelvis } from "./lowestQuadrupedPelvis";

/**
 * The turn maximising the hinds' joint bound, by golden-section search over
 * the range.
 */
export function searchQuadrupedPelvis(
  hips: readonly IQuadrupedPelvisHip[],
  margin: number,
): number {
  const half: number = (QUADRUPED_PELVIS_RANGE * Math.PI) / 360;
  const ratio: number = (Math.sqrt(5) - 1) / 2;
  let a: number = -half;
  let b: number = half;
  // Each golden-section reduction carries one interior turn and its
  // shared reach into the next interval.
  let c: number = b - ratio * (b - a);
  let d: number = a + ratio * (b - a);
  let low: number = lowestQuadrupedPelvis(hips, c, margin, true);
  let high: number = lowestQuadrupedPelvis(hips, d, margin, true);
  for (let k: number = 0; k < QUADRUPED_PELVIS_STEPS; k++) {
    if (low < high) {
      a = c;
      c = d;
      low = high;
      d = a + ratio * (b - a);
      high = lowestQuadrupedPelvis(hips, d, margin, true);
    } else {
      b = d;
      d = c;
      high = low;
      c = b - ratio * (b - a);
      low = lowestQuadrupedPelvis(hips, c, margin, true);
    }
  }
  return (a + b) / 2;
}
