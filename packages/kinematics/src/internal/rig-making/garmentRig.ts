import type {
  IAutoMovieGarmentCut,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IMadeRig } from "./IMadeRig";
import { rigFinding } from "./rigFinding";

/**
 * Reject excluded cloth-physics garment rig preparation in Kinematics.
 *
 * Cloth density, gravity-derived bending properties, garment sheet mechanics, and inertia
 * assembly belong outside pure kinematic animation.
 */
export function garmentRig(
  id: string,
  _cut: IAutoMovieGarmentCut,
): IAutoMovieStagingResult<IMadeRig, IMadeRig | null> {
  return {
    success: false,
    value: null,
    errors: [
      rigFinding({
        kind: "unsupported",
        segments: [],
        value: id,
        expected: "A pure kinematic rig without cloth-physics sheet preparation",
        reason: `Physical cloth-sheet and inertia rig preparation for garment "${id}" is excluded from Kinematics.`,
        fix: "Author garment deformation as a pure kinematic rig or move physical cloth preparation outside Kinematics.",
      }),
    ],
  };
}
