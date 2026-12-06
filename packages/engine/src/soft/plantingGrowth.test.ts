import type { IAutoMoviePlantingDomain, IAutoMoviePlantingState, IAutoMovieVector3 } from "@automovie/interface";

import { plantingRecipe } from "../../../../tooling/test-runner/src/support/render/plantingRecipe";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, it } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEnginePlanting } from "./AutoMovieEnginePlanting";

/** The default three-level fern at a growth stage with onset 1/4. */
function at(stage: number): IAutoMoviePlantingState {
  return AutoMovieEnginePlanting.growPlanting(plantingRecipe({ growth: { stage, onset: 0.25 } }));
}

/** A branch's length. */
function span(branch: { start: IAutoMovieVector3; end: IAutoMovieVector3 }): number {
  return Math.hypot(branch.end.x - branch.start.x, branch.end.y - branch.start.y, branch.end.z - branch.start.z);
}

/** A two-level recipe with a single child "a" at half the trunk. */
function oriented(props: { axis?: IAutoMovieVector3; direction?: IAutoMovieVector3; gravitropism?: number; directionJitter?: number }): IAutoMoviePlantingDomain {
  return plantingRecipe({
    structure: {
      ...plantingRecipe().structure,
      levels: 2,
      axis: props.axis ?? { x: 0, y: 1, z: 0 },
      children: [{ id: "a", direction: props.direction ?? { x: 1, y: 0, z: 0 }, offset: 0.5 }],
      gravitropism: props.gravitropism ?? 0,
      directionJitter: props.directionJitter ?? 0,
    },
    budget: { maxBranches: 8, maxLeaves: 0 },
  });
}

/** The unit world direction the single child grew along. */
function childAxis(domain: IAutoMoviePlantingDomain): IAutoMovieVector3 {
  const child = AutoMovieEnginePlanting.growPlanting(domain).branches[1]!;
  const length: number = span(child);
  return { x: (child.end.x - child.start.x) / length, y: (child.end.y - child.start.y) / length, z: (child.end.z - child.start.z) / length };
}

describe("AutoMovieEnginePlanting.growPlanting stages", () => {
  // e(l) = clamp((stage - onset l) / (1 - onset (levels - 1)), 0, 1): with three
  // levels and onset 1/4, e(0) = 2 stage, e(1) = 2 stage - 1/2, e(2) = 2 stage - 1.
  const root: number = 0.5 / Math.SQRT2;

  it("emerges nothing at stage zero, with null bounds", () => {
    const dormant = at(0);
    assert.deepEqual([dormant.branches.length, dormant.leaves.length, dormant.bounds, dormant.stage, dormant.domain], [0, 0, null, 0, "fern"]);
  });

  it("grows only a half-length trunk at a quarter stage", () => {
    const young = at(0.25);
    assert.equal(young.branches.length, 1);
    const [trunk] = young.branches;
    assert.deepEqual([trunk!.id, trunk!.level, trunk!.parent, trunk!.pruned], ["trunk", 0, null, false]);
    assert.ok(vclose(trunk!.start, { x: 0, y: 0, z: 0 }) && vclose(trunk!.end, { x: 0, y: 0.5, z: 0 }));
  });

  it("completes the trunk and half-extends the first order at half stage", () => {
    const half = at(0.5);
    assert.equal(half.branches.length, 3);
    assert.ok(vclose(half.branches[0]!.end, { x: 0, y: 1, z: 0 }));
    // (1, 1, 0) off a vertical trunk is (1, 1, 0)/sqrt 2, emerging at half the trunk.
    assert.ok(vclose(half.branches[1]!.start, { x: 0, y: 0.5, z: 0 }));
    assert.ok(vclose(half.branches[1]!.end, { x: root / 2, y: 0.5 + root / 2, z: 0 }));
    assert.ok(half.branches.every((branch) => branch.level < 2));
  });

  it("grows all seven segments at full stage with continuous, contracting radii", () => {
    const grown = at(1);
    assert.equal(grown.branches.length, 7);
    assert.equal(grown.branches.filter((branch) => branch.level === 2).length, 4);
    const [trunk, child] = grown.branches;
    assert.ok(vclose(child!.end, { x: root, y: 0.5 + root, z: 0 }));
    assert.deepEqual([trunk!.radiusStart, trunk!.radiusEnd, child!.radiusStart], [0.0625, 0.03125, 0.03125]);
    assert.deepEqual([child!.id, child!.parent], ["trunk/a", "trunk"]);
  });

  it("never shrinks its branch count or trunk over eleven stages", () => {
    const stages = Array.from({ length: 11 }, (_, index) => at(index / 10));
    for (let index: number = 1; index < stages.length; ++index) {
      const [now, before] = [stages[index]!, stages[index - 1]!];
      assert.ok(now.branches.length >= before.branches.length);
      if (before.branches.length !== 0) assert.ok(span(now.branches[0]!) >= span(before.branches[0]!));
    }
    assert.equal(stages[10]!.branches.length, 7);
  });

  it("extends a single level with no onset exactly by its stage", () => {
    const single = AutoMovieEnginePlanting.growPlanting(
      plantingRecipe({ structure: { ...plantingRecipe().structure, levels: 1 }, growth: { stage: 0.375, onset: 0 }, budget: { maxBranches: 4, maxLeaves: 0 } }),
    );
    assert.equal(single.branches.length, 1);
    assert.ok(nclose(span(single.branches[0]!), 0.375));
  });
});

describe("AutoMovieEnginePlanting.growPlanting child frames", () => {
  it("reads an authored direction in the parent's frame, the identity off a vertical trunk", () => {
    assert.ok(vclose(childAxis(oriented({})), { x: 1, y: 0, z: 0 }));
    assert.ok(vclose(childAxis(oriented({ direction: { x: 1, y: 1, z: 0 } })), { x: Math.SQRT1_2, y: Math.SQRT1_2, z: 0 }));
  });

  it("takes the other frame construction off a trunk along -z", () => {
    const lying = AutoMovieEnginePlanting.growPlanting(oriented({ axis: { x: 0, y: 0, z: -1 } }));
    assert.ok(vclose(lying.branches[0]!.end, { x: 0, y: 0, z: -1 }));
    assert.ok(vclose(lying.branches[1]!.start, { x: 0, y: 0, z: -0.5 }));
    assert.ok(vclose(lying.branches[1]!.end, { x: 0.5, y: 0, z: -0.5 }));
  });

  it("lets a full vertical bias override the authored direction and falls back to the parent's axis on cancellation", () => {
    assert.ok(vclose(childAxis(oriented({ gravitropism: 1 })), { x: 0, y: -1, z: 0 }));
    assert.ok(vclose(childAxis(oriented({ gravitropism: -1 })), { x: 0, y: 1, z: 0 }));
    // A half droop exactly cancels an authored +y: the blend has no length.
    assert.ok(vclose(childAxis(oriented({ direction: { x: 0, y: 1, z: 0 }, gravitropism: 0.5 })), { x: 0, y: 1, z: 0 }));
  });

  it("moves a direction by seeded spread, identically on every growth", () => {
    const spread = childAxis(oriented({ directionJitter: 0.5 }));
    assert.ok(!vclose(spread, { x: 1, y: 0, z: 0 }, 1e-3));
    assert.deepEqual(childAxis(oriented({ directionJitter: 0.5 })), spread);
  });
});
