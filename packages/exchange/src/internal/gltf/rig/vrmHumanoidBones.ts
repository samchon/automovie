import { AutoMovieCoreText } from "@automovie/core";
import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { object } from "../properties/object";
import { optionalObject } from "../properties/optionalObject";
import { requiredArray } from "../properties/requiredArray";
import { validNodeIndex } from "../properties/validNodeIndex";
import { HUMANOID_BONES } from "./HUMANOID_BONES";
import type { IHumanoidSlot } from "./IHumanoidSlot";
import { vrm0Bone } from "./vrm0Bone";

/**
 * Reads versioned VRM humanoid slots with thumb migration.
 *
 * `VRMC_vrm` takes precedence and sorts keys by code unit. VRM 0.x keeps array
 * order and refuses duplicate slots. Unknown bones or invalid indices throw.
 * Absent metadata yields an empty list.
 */
export function vrmHumanoidBones(
  document: Record<string, unknown>,
  nodes: unknown[],
): IHumanoidSlot[] {
  const extensions: Record<string, unknown> = optionalObject(
    document.extensions,
    "extensions",
  );
  if (extensions.VRMC_vrm !== undefined) {
    const vrm: Record<string, unknown> = object(
      extensions.VRMC_vrm,
      "extensions.VRMC_vrm",
    );
    const humanoid: Record<string, unknown> = object(
      vrm.humanoid,
      "extensions.VRMC_vrm.humanoid",
    );
    const bones: Record<string, unknown> = object(
      humanoid.humanBones,
      "extensions.VRMC_vrm.humanoid.humanBones",
    );
    return Object.entries(bones)
      .sort(([left]: [string, unknown], [right]: [string, unknown]): number =>
        AutoMovieCoreText.compareCodeUnits(left, right),
      )
      .map(([bone, value]: [string, unknown]): IHumanoidSlot => {
        if (Object.hasOwn(HUMANOID_BONES, bone) === false)
          throw new Error(`VRMC_vrm declares unknown humanoid bone "${bone}".`);
        const node: unknown = object(
          value,
          `extensions.VRMC_vrm.humanoid.humanBones.${bone}`,
        ).node;
        if (validNodeIndex(node, nodes.length) === false)
          throw new Error(
            `VRMC_vrm humanoid bone "${bone}" does not resolve to a node.`,
          );
        return { bone: bone as AutoMovieHumanoidBone, node: node as number };
      });
  }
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
    ).map((value: unknown, index: number): IHumanoidSlot => {
      const entry: Record<string, unknown> = object(
        value,
        `extensions.VRM.humanoid.humanBones[${index}]`,
      );
      const bone: AutoMovieHumanoidBone | undefined = vrm0Bone(entry.bone);
      if (
        bone === undefined ||
        validNodeIndex(entry.node, nodes.length) === false ||
        used.has(bone)
      )
        throw new Error(
          `VRM humanoid entry ${index} has an unknown, duplicate or dangling bone mapping.`,
        );
      used.add(bone);
      return { bone, node: entry.node as number };
    });
  }
  return [];
}
