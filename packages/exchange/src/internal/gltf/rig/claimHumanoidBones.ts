import { AutoMovieCoreHumanoidBoneParents } from "@automovie/core";
import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { HUMANOID_NAME_TABLES } from "./HUMANOID_NAME_TABLES";
import { REQUIRED_HUMANOID_BONES } from "./REQUIRED_HUMANOID_BONES";
import { canonicalBoneName } from "./canonicalBoneName";

/** Each node's bone under one convention. */
type Reading = readonly (AutoMovieHumanoidBone | undefined)[];

/**
 * Reads which nodes name which humanoid bones under the one naming convention
 * that describes the rig best.
 *
 * A convention scores one point for each name it finds below the bone its
 * hierarchy expects, or with no expected ancestor at all. Its required bones
 * are scored among themselves, so a misplaced optional bone never costs them a
 * point. The higher required score wins, then the higher score over every bone.
 * A rig that earns no required point has no humanoid bones. Every node that
 * claims a bone is listed in node order.
 *
 * Ported from `_match_count`, `_match_counts` and `create_human_bone_mapping`
 * in `human_bone_mapper.py` of saturday06's VRM-Addon-for-Blender at
 * a10784be18. MIT License, Copyright (c) 2018 iCyP, Copyright (c) 2022
 * saturday06. Its fallback that guesses bones from the shape of the hierarchy
 * is left out.
 *
 * @param names Each node's name, or null for a node that cannot be a bone.
 * @param parents Each node's parent index, an acyclic forest.
 */
export function claimHumanoidBones(
  names: readonly (string | null)[],
  parents: readonly (number | undefined)[],
): Map<AutoMovieHumanoidBone, number[]> {
  const canonical: (string | null)[] = names.map(
    (name: string | null): string | null =>
      name === null ? null : canonicalBoneName(name),
  );
  // A name that repeats is scored at its first node alone.
  const scored: boolean[] = canonical.map(
    (name: string | null, node: number): boolean =>
      name !== null && canonical.indexOf(name) === node,
  );
  let best: Reading = [];
  let bestRequired: number = 0;
  let bestAll: number = 0;
  for (const table of HUMANOID_NAME_TABLES) {
    const reading: Reading = names.map(
      (name: string | null, node: number): AutoMovieHumanoidBone | undefined =>
        name === null ? undefined : table.boneOf(name, canonical[node]!),
    );
    const requiredReading: Reading = reading.map(
      (
        bone: AutoMovieHumanoidBone | undefined,
      ): AutoMovieHumanoidBone | undefined =>
        bone !== undefined && REQUIRED_HUMANOID_BONES.has(bone)
          ? bone
          : undefined,
    );
    if (
      table.complete &&
      [...REQUIRED_HUMANOID_BONES].some(
        (bone: AutoMovieHumanoidBone): boolean =>
          !requiredReading.includes(bone),
      )
    )
      continue;
    const required: number = countPlacedBones(requiredReading, scored, parents);
    if (required === 0 || required < bestRequired) continue;
    const all: number = countPlacedBones(reading, scored, parents);
    if (required > bestRequired || all > bestAll) {
      best = reading;
      bestRequired = required;
      bestAll = all;
    }
  }

  const claims: Map<AutoMovieHumanoidBone, number[]> = new Map();
  for (const [node, bone] of best.entries()) {
    if (bone === undefined) continue;
    const nodes: number[] | undefined = claims.get(bone);
    if (nodes === undefined) claims.set(bone, [node]);
    else nodes.push(node);
  }
  return claims;
}

/**
 * Counts the scored names whose nearest read ancestor is their bone's nearest
 * humanoid ancestor that the reading holds, or that have no such ancestor.
 */
function countPlacedBones(
  reading: Reading,
  scored: readonly boolean[],
  parents: readonly (number | undefined)[],
): number {
  const present: Set<AutoMovieHumanoidBone | undefined> = new Set(reading);
  let count: number = 0;
  for (const [node, bone] of reading.entries()) {
    if (bone === undefined || !scored[node]) continue;
    let expected: AutoMovieHumanoidBone | null =
      AutoMovieCoreHumanoidBoneParents[bone];
    while (expected !== null && !present.has(expected))
      expected = AutoMovieCoreHumanoidBoneParents[expected];
    let ancestor: number | undefined = parents[node];
    while (ancestor !== undefined && reading[ancestor] === undefined)
      ancestor = parents[ancestor];
    if (
      expected === null ||
      (ancestor !== undefined && reading[ancestor] === expected)
    )
      ++count;
  }
  return count;
}
