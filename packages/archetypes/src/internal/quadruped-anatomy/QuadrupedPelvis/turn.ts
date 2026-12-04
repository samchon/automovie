import type { IHip } from "./IHip";
import { lowest } from "./lowest";
import { search } from "./search";
import { STEPS } from "./STEPS";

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
export function turn(
  hips: readonly IHip[],
  height: number,
  margin: number,
): number {
  if (lowest(hips, 0, margin, false) >= height) return 0;
  const best: number = search(hips, margin);
  if (lowest(hips, best, margin, false) < height) return best;
  let near: number = 0;
  let far: number = best;
  for (let k: number = 0; k < STEPS; k++) {
    const middle: number = (near + far) / 2;
    if (lowest(hips, middle, margin, false) >= height) far = middle;
    else near = middle;
  }
  return far;
}
