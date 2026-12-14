import type {
  AutoMovieHumanoidBone,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { DEFAULT_SEGMENT_MASS_FRACTION } from "./DEFAULT_SEGMENT_MASS_FRACTION";
import { SEGMENT_MASS_FRACTION } from "./SEGMENT_MASS_FRACTION";

/**
 * Prepare the weighted mean for one rig's resolved joint order. The measured
 * positions enter at the read. Repeated bones keep first insertion order and
 * the final resolved position, as the old keyed fold did.
 */
export function prepareWeightedCenterOfMass(
  bones: readonly AutoMovieHumanoidBone[],
): (resolved: readonly IAutoMovieResolvedBone[]) => IAutoMovieVector3 {
  let mass: number = 0;
  const rows: { place: number; weight: number }[] = [];
  for (const [index, bone] of bones.entries()) {
    if (bones.indexOf(bone) !== index) continue;
    const weight: number =
      SEGMENT_MASS_FRACTION[bone] ?? DEFAULT_SEGMENT_MASS_FRACTION;
    mass += weight;
    rows.push({ place: bones.lastIndexOf(bone), weight });
  }
  return (resolved): IAutoMovieVector3 => {
    let x: number = 0;
    let y: number = 0;
    let z: number = 0;
    for (const { place, weight } of rows) {
      const position = resolved[place]!.worldPosition;
      x += weight * position.x;
      y += weight * position.y;
      z += weight * position.z;
    }
    return { x: x / mass, y: y / mass, z: z / mass };
  };
}
