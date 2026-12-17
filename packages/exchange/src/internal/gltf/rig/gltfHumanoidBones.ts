import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { object } from "../properties/object";
import { requiredArray } from "../properties/requiredArray";
import { claimHumanoidBones } from "./claimHumanoidBones";

/**
 * Maps named skin joints to humanoid slots.
 *
 * Each slot lists every joint that claims it in node order. Its first joint
 * holds the slot. These names establish slot correspondence independently of
 * skin weights.
 */
export function gltfHumanoidBones(
  nodes: unknown[],
  skins: unknown[],
  parents: readonly (number | undefined)[],
): Map<AutoMovieHumanoidBone, number[]> {
  const joints: Set<unknown> = new Set<unknown>(
    skins.flatMap((value: unknown, index: number): unknown[] =>
      requiredArray(
        object(value, `skins[${index}]`).joints,
        `skins[${index}].joints`,
      ),
    ),
  );
  return claimHumanoidBones(
    nodes.map((value: unknown, index: number): string | null => {
      if (joints.has(index) === false) return null;
      const name: unknown = object(value, `nodes[${index}]`).name;
      return typeof name === "string" ? name : null;
    }),
    parents,
  );
}
