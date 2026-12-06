import type { IAutoMoviePlantingFoliage, IAutoMoviePlantingState, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { plantingRecipe } from "../../../../tooling/test-runner/src/support/render/plantingRecipe";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, it } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEnginePlanting } from "./AutoMovieEnginePlanting";

const PLAIN: IAutoMoviePlantingFoliage = { density: 4, minLevel: 1, size: { x: 0.05, y: 0.1, z: 0.05 }, scaleJitter: 0, rollJitter: 0 };

/** The default fern wearing one foliage rule, its trunk along an axis. */
function leafed(foliage: IAutoMoviePlantingFoliage | null, axis: IAutoMovieVector3 = { x: 0, y: 1, z: 0 }): IAutoMoviePlantingState {
  return AutoMovieEnginePlanting.growPlanting(plantingRecipe({ structure: { ...plantingRecipe().structure, axis }, foliage }));
}

/** Whether a quaternion has unit norm. */
function unit(q: IAutoMovieQuaternion): boolean {
  return nclose(Math.hypot(q.x, q.y, q.z, q.w), 1, 1e-12);
}

/** How many leaves a branch bears. */
function on(state: IAutoMoviePlantingState, branch: string): number {
  return state.leaves.filter((leaf) => leaf.branch === branch).length;
}

describe("AutoMovieEnginePlanting.growPlanting foliage", () => {
  it("bears floor(density x length) leaves on each branch from the minimum level", () => {
    const plain = leafed(PLAIN);
    assert.equal(leafed(null).leaves.length, 0);
    // Two 0.5 m first-order branches bear 2 each, four 0.25 m second-order ones 1 each.
    assert.deepEqual([plain.leaves.length, on(plain, "trunk/a"), on(plain, "trunk/a/a"), on(plain, "trunk")], [8, 2, 1, 0]);
    // From level 0 the 1 m trunk bears 4.
    assert.equal(on(leafed({ ...PLAIN, minLevel: 0 }), "trunk"), 4);
    assert.ok(plain.leaves.every((leaf) => plain.branches.some((branch) => branch.id === leaf.branch)));
  });

  it("places a leaf by a full transform carrying the blade's +y onto its branch by the shortest arc", () => {
    const [first] = leafed(PLAIN).leaves;
    // At (k + 1/2)/n = 1/4 of the 45-degree branch: (0, 0.5, 0) + 0.125 (1, 1, 0)/sqrt 2.
    const step: number = 0.125 / Math.SQRT2;
    assert.deepEqual([first!.branch, first!.id], ["trunk/a", "trunk/a:leaf#0"]);
    assert.ok(vclose(first!.translation, { x: step, y: 0.5 + step, z: 0 }));
    // (0, 0, -sin 22.5 degrees, cos 22.5 degrees).
    const expected: number[] = [0, 0, -Math.sqrt((1 - Math.SQRT1_2) / 2), Math.sqrt((1 + Math.SQRT1_2) / 2)];
    assert.ok([first!.rotation.x, first!.rotation.y, first!.rotation.z, first!.rotation.w].every((value, axis) => nclose(value, expected[axis]!)));
    assert.deepEqual(first!.scale, PLAIN.size);
    assert.ok(leafed(PLAIN).leaves.every((leaf) => unit(leaf.rotation)));
  });

  it("takes the half turn about +x on an exactly antiparallel branch", () => {
    const inverted = leafed({ ...PLAIN, minLevel: 0 }, { x: 0, y: -1, z: 0 });
    const trunkLeaf = inverted.leaves.find((leaf) => leaf.branch === "trunk")!;
    assert.ok(vclose(trunkLeaf.rotation, { x: 1, y: 0, z: 0 }));
    assert.ok(Object.is(trunkLeaf.rotation.w, 0));
  });

  it("varies seeded scale and roll inside the declared jitter, keeping unit rotations", () => {
    const varied = leafed({ ...PLAIN, scaleJitter: 0.5, rollJitter: 1 }).leaves;
    assert.ok(new Set(varied.map((leaf) => leaf.scale.y)).size > 1);
    assert.ok(varied.every((leaf) => leaf.scale.y >= 0.05 && leaf.scale.y <= 0.15));
    assert.ok(new Set(varied.map((leaf) => leaf.rotation.w)).size > 1);
    assert.ok(varied.every((leaf) => unit(leaf.rotation)));
  });
});
