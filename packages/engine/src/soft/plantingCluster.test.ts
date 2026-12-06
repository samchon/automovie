import type { IAutoMoviePlantingDomain, IAutoMoviePlantingPlacement } from "@automovie/interface";

import { plantingCluster } from "../../../../tooling/test-runner/src/support/render/plantingCluster";
import { plantingRecipe } from "../../../../tooling/test-runner/src/support/render/plantingRecipe";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, it } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEnginePlanting } from "./AutoMovieEnginePlanting";

/**
 * The smallest horizontal distance between two members, by a sweep over
 * members sorted by x that stops once the x gap alone reaches the best pair.
 */
function closestPair(placements: readonly IAutoMoviePlantingPlacement[]): number {
  const sorted = [...placements].sort((a, b) => a.translation.x - b.translation.x);
  let closest: number = Infinity;
  for (let a: number = 0; a < sorted.length; ++a)
    for (let b: number = a + 1; b < sorted.length && sorted[b]!.translation.x - sorted[a]!.translation.x < closest; ++b)
      closest = Math.min(closest, Math.hypot(sorted[b]!.translation.x - sorted[a]!.translation.x, sorted[b]!.translation.z - sorted[a]!.translation.z));
  return closest;
}

describe("AutoMovieEnginePlanting.arrangePlantingCluster", () => {
  const arrangement = AutoMovieEnginePlanting.arrangePlantingCluster(plantingCluster());

  it("places every member of an ordinary cluster inside its rectangle on the ground", () => {
    assert.deepEqual([arrangement.placements.length, arrangement.rejected, arrangement.cluster, arrangement.domain], [6, 0, "atrium-bed", "fern"]);
    assert.ok(arrangement.placements.every(({ translation }) => Math.abs(translation.x) <= 2 && Math.abs(translation.z) <= 2 && translation.y === 0));
    assert.notEqual(arrangement.bounds, null);
    assert.ok(arrangement.placements.every((placement, index) => placement.slot === index && placement.id === `atrium-bed#${index}`));
  });

  it("keeps members a spacing apart and counts the slots it cannot honour", () => {
    assert.ok(closestPair(arrangement.placements) >= 0.5);
    const tight = AutoMovieEnginePlanting.arrangePlantingCluster(plantingCluster({ count: 8, minSpacing: 3 }));
    assert.ok(closestPair(tight.placements) >= 3);
    assert.ok(tight.rejected > 0 && tight.rejected === 8 - tight.placements.length);
    // No rule refuses nothing, even when every member lands on one point.
    const packed = AutoMovieEnginePlanting.arrangePlantingCluster(plantingCluster({ count: 12, minSpacing: 0, extent: { x: 0, z: 0 } }));
    assert.deepEqual([packed.placements.length, packed.rejected, closestPair(packed.placements)], [12, 0, 0]);
    // A zero extent with a positive spacing admits the first slot alone.
    const crowded = AutoMovieEnginePlanting.arrangePlantingCluster(plantingCluster({ count: 4, extent: { x: 0, z: 0 }, minSpacing: 1 }));
    assert.deepEqual([crowded.placements.length, crowded.rejected, crowded.bounds?.min.x === crowded.bounds?.max.x], [1, 3, true]);
  });

  it("gives each member a pure unit yaw and three scale axes drawn inside their ranges", () => {
    for (const { rotation, scale } of arrangement.placements) {
      assert.deepEqual([rotation.x, rotation.z], [0, 0]);
      assert.ok(nclose(Math.hypot(rotation.y, rotation.w), 1, 1e-12));
      assert.ok(scale.x >= 0.75 && scale.x <= 1.25 && scale.y >= 0.5 && scale.y <= 1.5 && scale.z >= 0.75 && scale.z <= 1.25);
    }
    assert.ok(arrangement.placements.some(({ scale }) => scale.x !== scale.y && scale.y !== scale.z));
    assert.ok(new Set(arrangement.placements.map(({ rotation }) => rotation.y)).size > 1);
  });

  it("is a pure function of the cluster that changes with its seed", () => {
    assert.deepEqual(AutoMovieEnginePlanting.arrangePlantingCluster(plantingCluster()), arrangement);
    assert.notEqual(AutoMovieEnginePlanting.arrangePlantingCluster(plantingCluster({ seed: 99 })).placements[0]!.translation.x, arrangement.placements[0]!.translation.x);
  });

  it("places a lone unjittered member exactly on its anchor with the identity turn", () => {
    const [lone] = AutoMovieEnginePlanting.arrangePlantingCluster(
      plantingCluster({ count: 1, extent: { x: 0, z: 0 }, anchor: { x: 3, y: 1, z: -2 }, yawJitter: 0, scale: { min: { x: 1, y: 1, z: 1 }, max: { x: 1, y: 1, z: 1 } } }),
    ).placements;
    assert.deepEqual([lone!.translation, lone!.rotation, lone!.scale], [{ x: 3, y: 1, z: -2 }, { x: 0, y: 0, z: 0, w: 1 }, { x: 1, y: 1, z: 1 }]);
  });

  it("spaces and accounts for every slot of a 4,000-member meadow, reproducibly", () => {
    const meadow = () => AutoMovieEnginePlanting.arrangePlantingCluster(plantingCluster({ id: "meadow", count: 4_000, extent: { x: 40, z: 40 }, minSpacing: 1, attempts: 16 }));
    const crowd = meadow();
    assert.ok(crowd.placements.length > 3_000);
    assert.equal(crowd.placements.length + crowd.rejected, 4_000);
    assert.ok(closestPair(crowd.placements) >= 1);
    assert.deepEqual(meadow(), crowd);
  });
});

describe("AutoMovieEnginePlanting.plantingBudget", () => {
  const leafed: IAutoMoviePlantingDomain = plantingRecipe({
    foliage: { density: 4, minLevel: 1, size: { x: 0.05, y: 0.1, z: 0.05 }, scaleJitter: 0, rollJitter: 0 },
  });

  it("counts the complete tree per member and no leaf for a bare recipe, whatever its caps", () => {
    // 1 + 2 + 4 branches, six members.
    assert.deepEqual(AutoMovieEnginePlanting.plantingBudget({ domain: plantingRecipe(), cluster: plantingCluster() }), {
      domain: "fern",
      worstCaseBranches: 7,
      worstCaseLeaves: 0,
      maxBranches: 64,
      maxLeaves: 512,
      members: 6,
      worstCaseBranchInstances: 42,
      worstCaseLeafInstances: 0,
    });
  });

  it("counts the blades the density rule bears, and more under length jitter", () => {
    assert.equal(AutoMovieEnginePlanting.plantingBudget({ domain: leafed }).worstCaseLeaves, AutoMovieEnginePlanting.growPlanting(leafed).leaves.length);
    assert.equal(AutoMovieEnginePlanting.plantingBudget({ domain: leafed, cluster: plantingCluster() }).worstCaseLeafInstances, 8 * 6);
    assert.ok(
      AutoMovieEnginePlanting.plantingBudget({ domain: plantingRecipe({ structure: { ...leafed.structure, lengthJitter: 0.5 }, foliage: leafed.foliage }) }).worstCaseLeaves > 8,
    );
  });
});
