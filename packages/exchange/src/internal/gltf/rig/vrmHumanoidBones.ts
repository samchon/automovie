import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { object } from "../properties/object";
import { optionalObject } from "../properties/optionalObject";
import { requiredArray } from "../properties/requiredArray";
import { validNodeIndex } from "../properties/validNodeIndex";
import type { IHumanoidSlot } from "./IHumanoidSlot";
import { readVrmHumanBones } from "./readVrmHumanBones";
import { vrm0Bone } from "./vrm0Bone";

/**
 * Reads versioned VRM humanoid slots with thumb migration.
 *
 * `VRMC_vrm` takes precedence and sorts keys by code unit. VRM 0.x keeps array
 * order, refuses duplicate slots and leaves out a bone its exporter marked
 * absent with node -1. Unknown bones or invalid indices throw. Absent metadata
 * yields an empty list. `admitVrmHumanoid` checks the result as a whole.
 */
export function vrmHumanoidBones(
  document: Record<string, unknown>,
  nodes: unknown[],
): IHumanoidSlot[] {
  const extensions: Record<string, unknown> = optionalObject(
    document.extensions,
    "extensions",
  );
  if (extensions.VRMC_vrm !== undefined)
    return readVrmHumanBones(
      object(extensions.VRMC_vrm, "extensions.VRMC_vrm"),
      "VRMC_vrm",
      nodes.length,
    );
  if (extensions.VRM !== undefined) {
    const vrm: Record<string, unknown> = object(
      extensions.VRM,
      "extensions.VRM",
    );
    const humanoid: Record<string, unknown> = object(
      vrm.humanoid,
      "extensions.VRM.humanoid",
    );
    const used: Set<AutoMovieHumanoidBone> = new Set<AutoMovieHumanoidBone>();
    return requiredArray(
      humanoid.humanBones,
      "extensions.VRM.humanoid.humanBones",
    ).flatMap((value: unknown, index: number): IHumanoidSlot[] => {
      const entry: Record<string, unknown> = object(
        value,
        `extensions.VRM.humanoid.humanBones[${index}]`,
      );
      const bone: AutoMovieHumanoidBone | undefined = vrm0Bone(entry.bone);
      const absent: boolean = entry.node === -1;
      if (
        bone === undefined ||
        (!absent && validNodeIndex(entry.node, nodes.length) === false) ||
        used.has(bone)
      )
        throw new Error(
          `VRM humanoid entry ${index} has an unknown, duplicate or dangling bone mapping.`,
        );
      if (absent) return [];
      used.add(bone);
      return [{ bone, node: entry.node as number }];
    });
  }
  return [];
}
