import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { HUMANOID_BONES } from "./HUMANOID_BONES";
import type { IHumanoidSlot } from "./IHumanoidSlot";
import { REQUIRED_HUMANOID_BONES } from "./REQUIRED_HUMANOID_BONES";

/**
 * Bones whose immediate parent bone is mandatory in VRM 1.0 when the child bone
 * is present (`Needs Parent Bone: Yes` in `VRMC_vrm-1.0/humanoid.md`).
 */
const VRM1_REQUIRED_PARENTS: Readonly<Record<string, string>> = {
  upperChest: "chest",
  leftThumbProximal: "leftThumbMetacarpal",
  leftThumbDistal: "leftThumbProximal",
  leftIndexIntermediate: "leftIndexProximal",
  leftIndexDistal: "leftIndexIntermediate",
  leftMiddleIntermediate: "leftMiddleProximal",
  leftMiddleDistal: "leftMiddleIntermediate",
  leftRingIntermediate: "leftRingProximal",
  leftRingDistal: "leftRingIntermediate",
  leftLittleIntermediate: "leftLittleProximal",
  leftLittleDistal: "leftLittleIntermediate",
  rightThumbProximal: "rightThumbMetacarpal",
  rightThumbDistal: "rightThumbProximal",
  rightIndexIntermediate: "rightIndexProximal",
  rightIndexDistal: "rightIndexIntermediate",
  rightMiddleIntermediate: "rightMiddleProximal",
  rightMiddleDistal: "rightMiddleIntermediate",
  rightRingIntermediate: "rightRingProximal",
  rightRingDistal: "rightRingIntermediate",
  rightLittleIntermediate: "rightLittleProximal",
  rightLittleDistal: "rightLittleIntermediate",
};

/**
 * Holds declared humanoid slots to the VRM rules and tells what breaks them.
 *
 * VRM 1.0 and VRMA 1.0 require 15 core bones and enforce mandatory parent bones
 * (`upperChest` requires `chest`; finger intermediates/distals require their
 * preceding phalanx). VRM 0.x additionally requires `chest` (16 required bones).
 * No node may serve two bones, and each bone's node must lie below the node of
 * its nearest present ancestor. Usable source slots are preserved alongside
 * located findings.
 *
 * @reference [vrm-validator](https://github.com/vrm-c/vrm-validator): unique humanoid bone node assignment
 * @reference [VRM Specification](https://github.com/vrm-c/vrm-specification/blob/master/specification/VRMC_vrm-1.0/humanoid.md): VRM 1.0 required bones, mandatory parent bones and parent-child hierarchy
 * @param slots Declared bones with resolved nodes, one per bone.
 * @param parents Each node's parent index, an acyclic forest.
 * @param path Place of the declaration in the file.
 * @param findings Receives located format findings.
 * @param version Whether VRM 0.x or VRM 1.0/VRMA 1.0 rules apply.
 * @returns The slots, without a later bone of a node that already serves one.
 */
export function admitVrmHumanoid(
  slots: readonly IHumanoidSlot[],
  parents: readonly (number | undefined)[],
  path: string,
  findings: IAutoMovieGltfInspection.IFinding[],
  version: "0.x" | "1.0" = "1.0",
): IHumanoidSlot[] {
  const boneOf: Map<number, string> = new Map();
  const kept: IHumanoidSlot[] = slots.filter(
    ({ bone, node }: IHumanoidSlot): boolean => {
      const other: string | undefined = boneOf.get(node);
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
  const present: Set<string> = new Set(boneOf.values());
  const requiredBones: readonly string[] =
    version === "0.x"
      ? [...REQUIRED_HUMANOID_BONES, "chest"]
      : [...REQUIRED_HUMANOID_BONES];
  const missing: string[] = requiredBones.filter(
    (bone: string): boolean => !present.has(bone),
  );
  if (missing.length !== 0)
    findings.push({
      path,
      reason: `Bones that VRM requires are missing: ${missing.join(", ")}.`,
    });
  for (const { bone, node } of kept) {
    if (version === "1.0" && Object.hasOwn(VRM1_REQUIRED_PARENTS, bone)) {
      const mandatoryParent: string = VRM1_REQUIRED_PARENTS[bone]!;
      if (!present.has(mandatoryParent))
        findings.push({
          path,
          reason: `"${bone}" requires "${mandatoryParent}" to be declared in VRM 1.0. It was kept.`,
        });
    }
    let parent: string | null = HUMANOID_BONES[bone];
    while (parent !== null && !present.has(parent))
      parent = HUMANOID_BONES[parent];
    let ancestor: number | undefined = parents[node];
    while (ancestor !== undefined && !boneOf.has(ancestor))
      ancestor = parents[ancestor];
    const actual: string | null =
      ancestor === undefined ? null : boneOf.get(ancestor)!;
    if (actual !== parent)
      findings.push({
        path,
        reason: `"${bone}" lies below ${below(actual)}, where VRM asks for ${below(parent)}. It was kept.`,
      });
  }
  return kept;
}

function below(bone: string | null): string {
  return bone === null ? "no other bone" : `"${bone}"`;
}
