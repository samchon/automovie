import type {
  IAutoMovieModelProducts,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IMadeRig } from "./IMadeRig";
import { rigAnswer } from "./rigAnswer";
import { rigFinding } from "./rigFinding";

/**
 * Reject excluded cloth-physics dressing rig preparation in Kinematics.
 *
 * Returns a pure kinematic root rig with `mass: null` and zero physical sheet or inertia
 * computations, reporting an explicit finding whenever cloth layers are supplied.
 */
export function dressingRig(
  id: string,
  layers: readonly IAutoMovieModelProducts.ILayer[],
): IAutoMovieStagingResult<IMadeRig, IMadeRig> {
  const rig: IMadeRig = {
    type: "rig",
    id,
    links: [
      {
        id: ROOT,
        mass: null,
        solids: [],
      },
    ],
    sites: [],
    materials: [],
  };
  const errors = layers.map((layer, index) =>
    rigFinding({
      kind: "unsupported",
      segments: ["layers", index, "garment"],
      value: layer.id,
      expected: "A pure kinematic rig without cloth-physics sheet preparation",
      reason: `Physical cloth-sheet and inertia rig preparation for dressing layer "${layer.id}" is excluded from Kinematics.`,
      fix: "Author garment deformation as a pure kinematic rig or move physical cloth preparation outside Kinematics.",
    }),
  );
  return rigAnswer(rig, errors, []);
}

/** The link in whose frame the rig rests. */
const ROOT: string = "root";
