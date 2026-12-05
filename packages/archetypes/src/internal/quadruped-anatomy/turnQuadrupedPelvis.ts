import type { IQuadrupedPelvisHip } from "./IQuadrupedPelvisHip";
import { lowestQuadrupedPelvis } from "./lowestQuadrupedPelvis";
import { searchQuadrupedPelvis } from "./searchQuadrupedPelvis";
import { QUADRUPED_PELVIS_STEPS } from "./QUADRUPED_PELVIS_STEPS";

/**
 * The turn nearest rest at which every hind reaches its goal at a root
 * translation.
 * Parameter hips: Each hind's hip and constraint.
 * Parameter height: The chosen root translation, metres.
 * Parameter margin: The coordinate roundoff budget, metres: each hip is aimed
 * this far inside its reach so the exact limb solve admits it.
 * Returns: The turn, radians, right-handed about +X; zero when the rest hips
 * reach; the best turn when none lets all reach, which the limb solve then
 * refuses.
 */
export function turnQuadrupedPelvis(
  hips: readonly IQuadrupedPelvisHip[],
  height: number,
  margin: number,
): number {
  if (lowestQuadrupedPelvis(hips, 0, margin, false) >= height) return 0;
  const best: number = searchQuadrupedPelvis(hips, margin);
  if (lowestQuadrupedPelvis(hips, best, margin, false) < height) return best;
  let near: number = 0;
  let far: number = best;
  for (let k: number = 0; k < QUADRUPED_PELVIS_STEPS; k++) {
    const middle: number = (near + far) / 2;
    if (lowestQuadrupedPelvis(hips, middle, margin, false) >= height) far = middle;
    else near = middle;
  }
  return far;
}
