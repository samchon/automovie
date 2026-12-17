import type { IQuadrupedPelvisHip } from "./IQuadrupedPelvisHip";
import { QUADRUPED_PELVIS_RANGE } from "./QUADRUPED_PELVIS_RANGE";
import { QUADRUPED_PELVIS_STEPS } from "./QUADRUPED_PELVIS_STEPS";
import { leastQuadrupedScapula } from "./leastQuadrupedScapula";
import { lowestQuadrupedPelvis } from "./lowestQuadrupedPelvis";
import { searchQuadrupedPelvis } from "./searchQuadrupedPelvis";

/**
 * The turn nearest rest at which every hind reaches its goal at a root
 * translation.
 * @param hips Each hind's hip and constraint.
 * @param height The chosen root translation, metres.
 * @param margin The coordinate roundoff budget, metres: each hip is aimed
 * this far inside its reach so the exact limb solve admits it.
 * @returns The turn, radians, right-handed about +X; zero when the rest hips
 * reach; the best turn when none lets all reach, which the limb solve then
 * refuses.
 */
export function turnQuadrupedPelvis(
  hips: readonly IQuadrupedPelvisHip[],
  height: number,
  margin: number,
): number {
  if (lowestQuadrupedPelvis(hips, 0, margin, false) >= height) return 0;
  // The nearest turn allowed by one hip is also the nearest shared
  // turn if every other hip reaches there. Check the exact common cap
  // before accepting the cosine-law crossing, including at tangencies.
  for (const { joint, goal, reach } of hips) {
    const turn: number = leastQuadrupedScapula(
      joint,
      goal,
      { ...reach, maximum: reach.maximum - margin },
      height,
      0,
      QUADRUPED_PELVIS_RANGE,
    );
    if (
      turn !== 0 &&
      lowestQuadrupedPelvis(hips, turn, margin, false) >= height
    )
      return turn;
  }
  const best: number = searchQuadrupedPelvis(hips, margin);
  if (lowestQuadrupedPelvis(hips, best, margin, false) < height) return best;
  let near: number = 0;
  let far: number = best;
  for (let k: number = 0; k < QUADRUPED_PELVIS_STEPS; k++) {
    const middle: number = (near + far) / 2;
    if (lowestQuadrupedPelvis(hips, middle, margin, false) >= height)
      far = middle;
    else near = middle;
  }
  return far;
}
