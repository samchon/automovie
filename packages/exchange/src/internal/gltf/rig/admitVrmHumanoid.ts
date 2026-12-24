import { AutoMovieHumanoidBoneParents } from "@automovie/human";
import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import type { IHumanoidSlot } from "./IHumanoidSlot";
import { REQUIRED_HUMANOID_BONES } from "./REQUIRED_HUMANOID_BONES";

/**
 * Holds declared humanoid slots to the VRM rules and tells what breaks them.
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
 * @param path Place of the declaration in the file.
 * @returns The slots, without a later bone of a node that already serves one.
 */
export function admitVrmHumanoid(
  slots: readonly IHumanoidSlot[],
  parents: readonly (number | undefined)[],
  path: string,
  findings: IAutoMovieGltfInspection.IFinding[],
): IHumanoidSlot[] {
  const boneOf: Map<number, AutoMovieHumanoidBone> = new Map();
  const kept: IHumanoidSlot[] = slots.filter(
    ({ bone, node }: IHumanoidSlot): boolean => {
      const other: AutoMovieHumanoidBone | undefined = boneOf.get(node);
      if (other === undefined) {
        boneOf.set(node, bone);
        return true;
      }
      findings.push({
        path,
        reason: `nodes[${node}] serves both "${other}" and "${bone}". The first was kept.`,
      });
      return false;
    },
  );
  const present: Set<AutoMovieHumanoidBone> = new Set(boneOf.values());
  const missing: AutoMovieHumanoidBone[] = [...REQUIRED_HUMANOID_BONES].filter(
    (bone: AutoMovieHumanoidBone): boolean => !present.has(bone),
  );
  if (missing.length !== 0)
    findings.push({
      path,
      reason: `Bones that VRM requires are missing: ${missing.join(", ")}.`,
    });
  for (const { bone, node } of kept) {
    let parent: AutoMovieHumanoidBone | null =
      AutoMovieHumanoidBoneParents[bone];
    while (parent !== null && !present.has(parent))
      parent = AutoMovieHumanoidBoneParents[parent];
    let ancestor: number | undefined = parents[node];
    while (ancestor !== undefined && !boneOf.has(ancestor))
      ancestor = parents[ancestor];
    const actual: AutoMovieHumanoidBone | null =
      ancestor === undefined ? null : boneOf.get(ancestor)!;
    if (actual !== parent)
      findings.push({
        path,
        reason: `"${bone}" lies below ${below(actual)}, where VRM asks for ${below(parent)}. It was kept.`,
      });
  }
  return kept;
}

function below(bone: AutoMovieHumanoidBone | null): string {
  return bone === null ? "no other bone" : `"${bone}"`;
}
