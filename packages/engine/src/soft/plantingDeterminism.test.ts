import type { IAutoMoviePlantingDomain, IAutoMoviePlantingState } from "@automovie/interface";

import { plantingRecipe } from "../../../../tooling/test-runner/src/support/render/plantingRecipe";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, it } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEnginePlanting } from "./AutoMovieEnginePlanting";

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

describe("AutoMovieEnginePlanting.growPlanting determinism", () => {
  const once = AutoMovieEnginePlanting.growPlanting(jittered(20_260_810));

  it("derives the same state, signed zeros included, from equal recipes whatever their identity", () => {
    assert.deepEqual(AutoMovieEnginePlanting.growPlanting(jittered(20_260_810)), once);
    assert.deepEqual(AutoMovieEnginePlanting.growPlanting(structuredClone(jittered(20_260_810))), once);
    assert.equal(AutoMovieEnginePlanting.plantingStateDigest(AutoMovieEnginePlanting.growPlanting(jittered(20_260_810))), AutoMovieEnginePlanting.plantingStateDigest(once));
  });

  it("varies with the seed and spreads branch lengths only under jitter", () => {
    assert.notEqual(AutoMovieEnginePlanting.plantingStateDigest(AutoMovieEnginePlanting.growPlanting(jittered(7))), AutoMovieEnginePlanting.plantingStateDigest(once));
    const plain = lengths(AutoMovieEnginePlanting.growPlanting(plantingRecipe()), 1);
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
    assert.throws(() => AutoMovieEnginePlanting.growPlanting(plantingRecipe({ budget: { maxBranches: 3, maxLeaves: 512 } })), {
      message: 'planting "fern" exceeded its declared cap of 3 branches',
    });
    assert.throws(() => AutoMovieEnginePlanting.growPlanting(leaves(4, 1, 2)), { message: 'planting "fern" exceeded its declared cap of 2 leaves' });
    assert.throws(() => AutoMovieEnginePlanting.growPlanting(leaves(1e12, 0, 16)), { message: 'planting "fern" exceeded its declared cap of 16 leaves' });
  });
});
