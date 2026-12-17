import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { object } from "../properties/object";
import { requiredArray } from "../properties/requiredArray";
import type { IHumanoidSlot } from "./IHumanoidSlot";
import { humanoidBoneOfName } from "./humanoidBoneOfName";

/**
 * Maps named skin joints to humanoid slots.
 *
 * The first recognized claimant in source order wins. These names establish
 * slot correspondence independently of skin weights.
 */
export function gltfHumanoidBones(
  nodes: unknown[],
  skins: unknown[],
): IHumanoidSlot[] {
  const joints: Set<unknown> = new Set<unknown>(
    skins.flatMap((value: unknown, index: number): unknown[] =>
      requiredArray(
        object(value, `skins[${index}]`).joints,
        `skins[${index}].joints`,
      ),
    ),
  );
  const used: Set<AutoMovieHumanoidBone> = new Set<AutoMovieHumanoidBone>();
  const slots: IHumanoidSlot[] = [];
  nodes.forEach((value: unknown, index: number): void => {
    if (joints.has(index) === false) return;
    const name: unknown = object(value, `nodes[${index}]`).name;
    if (typeof name !== "string") return;
    const bone: AutoMovieHumanoidBone | undefined = humanoidBoneOfName(name);
    if (bone === undefined || used.has(bone)) return;
    used.add(bone);
    slots.push({ bone, node: index });
  });
  return slots;
}
