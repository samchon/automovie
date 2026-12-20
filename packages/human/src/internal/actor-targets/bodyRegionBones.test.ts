import type { AutoMovieHumanoidBone } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { namedFacts } from "../test/archetypes/namedFacts";
import { bodyRegionBones } from "./bodyRegionBones";

describe("bodyRegionBones", (): void => {
  function disjoint(
    a: readonly AutoMovieHumanoidBone[],
    b: readonly AutoMovieHumanoidBone[],
  ): boolean {
    const set: Set<AutoMovieHumanoidBone> = new Set(a);
    return b.every((x: AutoMovieHumanoidBone): boolean => !set.has(x));
  }

  /**
   * Observe literal region sizes, selected semantic membership, disjointness and
   * fullBody concatenation. The runtime unit does not enumerate the complete
   * AutoMovieHumanoidBone union independently, so extending that vocabulary
   * without updating the partition is outside these assertions.
   *
   * Current bodyRegionBones declares its three lists with satisfies readonly
   * AutoMovieHumanoidBone[], which admits each named element but does not prove
   * vocabulary exhaustiveness.
   *
   * Scenarios:
   *
   * 1. Each region owns the expected bones (lower = hips+legs, upper = torso+arms+
   *    fingers, head = neck/head/eyes/jaw, face = none).
   * 2. The three bony regions are pairwise disjoint.
   * 3. `fullBody` is exactly their concatenation, element for element. Nothing here
   *    asserts independent vocabulary completeness; the unique population is
   *    additionally fixed at 55.
   */
  test("observe literal region sizes, selected semantic membership, disjointness and fullBody concatenation", (): void => {
    const lower: readonly AutoMovieHumanoidBone[] =
      bodyRegionBones("lowerBody");
    const upper: readonly AutoMovieHumanoidBone[] =
      bodyRegionBones("upperBody");
    const head: readonly AutoMovieHumanoidBone[] =
      bodyRegionBones("head");
    const face: readonly AutoMovieHumanoidBone[] =
      bodyRegionBones("face");
    const full: readonly AutoMovieHumanoidBone[] =
      bodyRegionBones("fullBody");

    // 1. membership
    assert.deepEqual(lower.length, 9, "lowerBody owns 9 bones");
    assert.deepEqual(namedFacts([
        ["lowerIncludesHips", (): boolean => lower.includes("hips")],
        ["lowerIncludesLeftFoot", (): boolean => lower.includes("leftFoot")],
      ]), { lowerIncludesHips: true, lowerIncludesLeftFoot: true }, "lowerBody has hips + a foot");
    assert.deepEqual(upper.length, 41, "upperBody owns 41 bones");
    assert.deepEqual(namedFacts([
        ["upperIncludesSpine", (): boolean => upper.includes("spine")],
        ["upperIncludesLeftHand", (): boolean => upper.includes("leftHand")],
        [
          "upperIncludesRightLittleDistal",
          (): boolean => upper.includes("rightLittleDistal"),
        ],
      ]), {
        upperIncludesSpine: true,
        upperIncludesLeftHand: true,
        upperIncludesRightLittleDistal: true,
      }, "upperBody has spine, a hand, a finger");
    assert.deepEqual(head.length, 5, "head owns 5 bones");
    assert.deepEqual(namedFacts([
        ["headIncludesNeck", (): boolean => head.includes("neck")],
        ["headIncludesJaw", (): boolean => head.includes("jaw")],
      ]), { headIncludesNeck: true, headIncludesJaw: true }, "head has neck + jaw");
    assert.deepEqual(face.length, 0, "face owns no bones");

    // 2. pairwise disjoint
    assert.ok(disjoint(lower, upper), "lower ∩ upper = ∅");
    assert.ok(disjoint(lower, head), "lower ∩ head = ∅");
    assert.ok(disjoint(upper, head), "upper ∩ head = ∅");

    // 3. fullBody preserves the current three-list order and unique population.
    assert.deepEqual([...full], [...lower, ...upper, ...head], "fullBody is the three regions concatenated");
    assert.deepEqual(new Set(full).size, 55, "fullBody has no duplicates");
  });
});
