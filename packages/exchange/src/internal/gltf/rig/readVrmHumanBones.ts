import { AutoMovieGeometryText } from "@automovie/geometry";
import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { object } from "../properties/object";
import { validNodeIndex } from "../properties/validNodeIndex";
import { HUMANOID_BONES } from "./HUMANOID_BONES";
import type { IHumanoidSlot } from "./IHumanoidSlot";

/**
 * Reads the `humanoid.humanBones` member that `VRMC_vrm` and
 * `VRMC_vrm_animation` share, in code-unit order of the bone names.
 */
export function readVrmHumanBones(
  extension: Record<string, unknown>,
  name: "VRMC_vrm" | "VRMC_vrm_animation",
  nodeCount: number,
): IHumanoidSlot[] {
  const path: string = `extensions.${name}.humanoid`;
  const bones: Record<string, unknown> = object(
    object(extension.humanoid, path).humanBones,
    `${path}.humanBones`,
  );
  return Object.entries(bones)
    .sort(([left]: [string, unknown], [right]: [string, unknown]): number =>
      AutoMovieGeometryText.compareCodeUnits(left, right),
    )
    .map(([bone, value]: [string, unknown]): IHumanoidSlot => {
      if (Object.hasOwn(HUMANOID_BONES, bone) === false)
        throw new Error(`${name} declares unknown humanoid bone "${bone}".`);
      const node: unknown = object(value, `${path}.humanBones.${bone}`).node;
      if (validNodeIndex(node, nodeCount) === false)
        throw new Error(
          `${name} humanoid bone "${bone}" does not resolve to a node.`,
        );
      return { bone: bone as AutoMovieHumanoidBone, node: node as number };
    });
}
