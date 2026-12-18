import { AutoMovieCoreHumanoidBoneParents } from "@automovie/core";
import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { IHumanoidSlot } from "./IHumanoidSlot";
import { REQUIRED_HUMANOID_BONES } from "./REQUIRED_HUMANOID_BONES";

/**
 * Admits declared humanoid slots by the VRM rules, or throws.
 *
 * The fifteen required bones are present, no node serves two bones, and each
 * bone's node lies below the node of its nearest present ancestor. Nodes
 * outside the humanoid may lie between them.
 *
 * Reference: `HumanBones.link` in vrm-c's `vrm-validator` at 43a0c8df20 for
 * uniqueness, and "Humanoid bone parent-child relationship" in VRM 1.0
 * `humanoid.md` at 94e82dd346 for the order.
 *
 * @param slots Declared bones with resolved nodes, one per bone.
 * @param parents Each node's parent index, an acyclic forest.
 * @param source Name of the declaration, for the reported reason.
 */
export function admitVrmHumanoid(
  slots: readonly IHumanoidSlot[],
  parents: readonly (number | undefined)[],
  source: string,
): void {
  const nodeOf: Map<AutoMovieHumanoidBone, number> = new Map();
  const boneOf: Map<number, AutoMovieHumanoidBone> = new Map();
  for (const { bone, node } of slots) {
    const other: AutoMovieHumanoidBone | undefined = boneOf.get(node);
    if (other !== undefined)
      throw new Error(
        `${source} assigns nodes[${node}] to both "${other}" and "${bone}".`,
      );
    boneOf.set(node, bone);
    nodeOf.set(bone, node);
  }
  const missing: AutoMovieHumanoidBone[] = [...REQUIRED_HUMANOID_BONES].filter(
    (bone: AutoMovieHumanoidBone): boolean => !nodeOf.has(bone),
  );
  if (missing.length !== 0)
    throw new Error(
      `${source} is missing required humanoid bones: ${missing.join(", ")}.`,
    );
  for (const { bone, node } of slots) {
    let parent: AutoMovieHumanoidBone | null =
      AutoMovieCoreHumanoidBoneParents[bone];
    while (parent !== null && !nodeOf.has(parent))
      parent = AutoMovieCoreHumanoidBoneParents[parent];
    let ancestor: number | undefined = parents[node];
    while (ancestor !== undefined && !boneOf.has(ancestor))
      ancestor = parents[ancestor];
    const actual: AutoMovieHumanoidBone | null =
      ancestor === undefined ? null : boneOf.get(ancestor)!;
    if (actual !== parent)
      throw new Error(
        `${source} bone "${bone}" must lie below ${JSON.stringify(parent)}, not ${JSON.stringify(actual)}.`,
      );
  }
}
