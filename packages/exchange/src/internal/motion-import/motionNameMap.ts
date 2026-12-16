import type {
  AutoMovieHumanoidBone,
  IAutoMovieExternalMotionNodeInspection,
  IAutoMovieImportedNodeBoneMapping,
} from "@automovie/interface";

import { humanoidBoneOfName } from "../gltf/rig/humanoidBoneOfName";

/** Suggest a slot only if exactly one node claimed it, including alias collisions. */
export function motionNameMap(
  nodes: readonly IAutoMovieExternalMotionNodeInspection[],
): IAutoMovieImportedNodeBoneMapping[] {
  const unique: Map<AutoMovieHumanoidBone, string | null> = new Map();
  for (const { id, name } of nodes) {
    if (name === null) continue;
    const bone: AutoMovieHumanoidBone | undefined = humanoidBoneOfName(name);
    if (bone !== undefined) unique.set(bone, unique.has(bone) ? null : id);
  }
  const mapping: IAutoMovieImportedNodeBoneMapping[] = [];
  for (const [bone, node] of unique)
    if (node !== null) mapping.push({ node, bone });
  return mapping;
}
