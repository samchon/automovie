import type {
  AutoMovieHumanoidBone,
  IAutoMovieExternalMotionNodeInspection,
  IAutoMovieImportedNodeBoneMapping,
} from "@automovie/interface";

import type { IAutoMovieJointMapping } from "../../motion/IAutoMovieJointMapping";
import { HUMANOID_RIG } from "../gltf/rig/HUMANOID_RIG";
import { proposeJoints } from "../joint-names/proposeJoints";

/**
 * Proposes the human bones that the names of the nodes give, for a person to
 * confirm. Another body's joints come from `proposeJoints` with its own rig.
 *
 * @todo Waits for the engine to take a rig with joints of any name, which
 *   `IAutoMovieImportedNodeBoneMapping.bone` then holds; then the readers take the
 *   rig from their options and this function goes.
 */
export function motionNameMap(
  nodes: readonly IAutoMovieExternalMotionNodeInspection[],
): IAutoMovieImportedNodeBoneMapping[] {
  return proposeJoints(nodes, HUMANOID_RIG).map(
    ({
      node,
      joint,
    }: IAutoMovieJointMapping.IPair<AutoMovieHumanoidBone>): IAutoMovieImportedNodeBoneMapping => ({
      node,
      bone: joint,
    }),
  );
}
