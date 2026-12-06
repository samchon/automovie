import type { IAutoMoviePlantingState, IAutoMoviePruningEnvelope } from "@automovie/interface";

import { plantingRecipe } from "../../../../tooling/test-runner/src/support/render/plantingRecipe";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, it } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEnginePlanting } from "./AutoMovieEnginePlanting";

/** The default unit-trunk fern under one pruning envelope. */
function clipped(pruning: IAutoMoviePruningEnvelope): IAutoMoviePlantingState {
  return AutoMovieEnginePlanting.growPlanting(plantingRecipe({ pruning }));
}

/** The branch with an id, if grown. */
function branch(state: IAutoMoviePlantingState, id: string) {
  return state.branches.find((item) => item.id === id);
}

const CEILING: IAutoMoviePruningEnvelope = { kind: "box", min: { x: -1, y: -1, z: -1 }, max: { x: 1, y: 0.75, z: 1 } };
const free = clipped({ kind: "none" });

describe("AutoMovieEnginePlanting.growPlanting pruning", () => {
  it("cuts the trunk where it leaves a box or a sphere and drops the child that would emerge past the cut", () => {
    // The box's slab and the 0.75 m sphere's quadratic root cut at the same point.
    for (const cut of [clipped(CEILING), clipped({ kind: "sphere", center: { x: 0, y: 0, z: 0 }, radius: 0.75 })]) {
      assert.ok(vclose(cut.branches[0]!.end, { x: 0, y: 0.75, z: 0 }));
      assert.equal(cut.branches[0]!.pruned, true);
      // "a" emerges at half height and survives; "b" would emerge at the tip.
      assert.ok(vclose(branch(cut, "trunk/a")!.start, { x: 0, y: 0.5, z: 0 }));
      assert.equal(branch(cut, "trunk/b"), undefined);
    }
  });

  it("grows nothing, with null bounds, when the base lies outside the envelope", () => {
    for (const pruning of [
      { kind: "box", min: { x: 4, y: 4, z: 4 }, max: { x: 5, y: 5, z: 5 } },
      { kind: "sphere", center: { x: 9, y: 9, z: 9 }, radius: 1 },
    ] as const) {
      const missed = clipped(pruning);
      assert.deepEqual([missed.branches.length, missed.bounds], [0, null]);
    }
  });

  it("cuts and flags nothing when the whole plant fits, which digests like no envelope", () => {
    assert.ok(vclose(free.branches[0]!.end, { x: 0, y: 1, z: 0 }));
    for (const roomy of [
      clipped({ kind: "box", min: { x: -4, y: -4, z: -4 }, max: { x: 4, y: 4, z: 4 } }),
      clipped({ kind: "sphere", center: { x: 0, y: 0, z: 0 }, radius: 10 }),
      free,
    ]) {
      assert.equal(roomy.branches.length, 7);
      assert.ok(roomy.branches.every((item) => !item.pruned));
      assert.ok(vclose(roomy.branches[0]!.end, { x: 0, y: 1, z: 0 }));
      assert.equal(AutoMovieEnginePlanting.plantingStateDigest(roomy), AutoMovieEnginePlanting.plantingStateDigest(free));
    }
  });

  it("carries a cut in the digest, reproducibly", () => {
    const cut = AutoMovieEnginePlanting.plantingStateDigest(clipped(CEILING));
    assert.notEqual(cut, AutoMovieEnginePlanting.plantingStateDigest(free));
    assert.equal(AutoMovieEnginePlanting.plantingStateDigest(clipped({ ...CEILING })), cut);
  });
});
