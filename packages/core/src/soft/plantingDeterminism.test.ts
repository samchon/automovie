import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type { IAutoMoviePlantingDomain, IAutoMoviePlantingState } from "@automovie/interface";

import { plantingRecipe } from "../internal/test/render/plantingRecipe";
import { AutoMovieCorePlanting } from "./AutoMovieCorePlanting";

/** The default fern with every seeded decision live. */
function jittered(seed: number): IAutoMoviePlantingDomain {
  return plantingRecipe({
    seed,
    structure: { ...plantingRecipe().structure, directionJitter: 0.5, lengthJitter: 0.5, gravitropism: 0.25 },
    foliage: { density: 6, minLevel: 0, size: { x: 0.05, y: 0.125, z: 0.05 }, scaleJitter: 0.5, rollJitter: 1 },
  });
}

/** The lengths of a state's branches at one level. */
function lengths(state: IAutoMoviePlantingState, level: number): number[] {
  return state.branches
    .filter((branch) => branch.level === level)
    .map((branch) => Math.hypot(branch.end.x - branch.start.x, branch.end.y - branch.start.y, branch.end.z - branch.start.z));
}

describe("AutoMovieCorePlanting.growPlanting determinism", () => {
  const once = AutoMovieCorePlanting.growPlanting(jittered(20_260_810));

  it("derives the same state, signed zeros included, from equal recipes whatever their identity", () => {
    assert.deepEqual(AutoMovieCorePlanting.growPlanting(jittered(20_260_810)), once);
    assert.deepEqual(AutoMovieCorePlanting.growPlanting(structuredClone(jittered(20_260_810))), once);
    assert.equal(AutoMovieCorePlanting.plantingStateDigest(AutoMovieCorePlanting.growPlanting(jittered(20_260_810))), AutoMovieCorePlanting.plantingStateDigest(once));
  });

  it("varies with the seed and spreads branch lengths only under jitter", () => {
    assert.notEqual(AutoMovieCorePlanting.plantingStateDigest(AutoMovieCorePlanting.growPlanting(jittered(7))), AutoMovieCorePlanting.plantingStateDigest(once));
    const plain = lengths(AutoMovieCorePlanting.growPlanting(plantingRecipe()), 1);
    assert.ok(plain.every((length) => nclose(length, 0.5, 1e-12)));
    const spread = lengths(once, 1);
    assert.ok(spread.some((length) => !nclose(length, spread[0]!, 1e-9)));
  });

  it("throws at the declared branch and leaf caps, before a trillion-per-metre density allocates", () => {
    const leaves = (density: number, minLevel: number, maxLeaves: number): IAutoMoviePlantingDomain =>
      plantingRecipe({
        foliage: { density, minLevel, size: { x: 0.05, y: 0.1, z: 0.05 }, scaleJitter: 0, rollJitter: 0 },
        budget: { maxBranches: 64, maxLeaves },
      });
    assert.throws(() => AutoMovieCorePlanting.growPlanting(plantingRecipe({ budget: { maxBranches: 3, maxLeaves: 512 } })), {
      message: 'planting "fern" exceeded its declared cap of 3 branches',
    });
    assert.throws(() => AutoMovieCorePlanting.growPlanting(leaves(4, 1, 2)), { message: 'planting "fern" exceeded its declared cap of 2 leaves' });
    assert.throws(() => AutoMovieCorePlanting.growPlanting(leaves(1e12, 0, 16)), { message: 'planting "fern" exceeded its declared cap of 16 leaves' });
  });
});
