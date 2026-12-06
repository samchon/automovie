import type {
  IAutoMoviePlantingDomain,
  IAutoMoviePlantingState,
  IAutoMoviePruningEnvelope,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { growPlanting } from "./growPlanting";

/** An upright 2 m trunk of radius 0.1 with one upright child at its tip. */
function recipe(
  levels: number,
  stage: number,
  pruning: IAutoMoviePruningEnvelope = { kind: "none" },
  maxBranches: number = 10,
): IAutoMoviePlantingDomain {
  return {
    version: 1,
    id: "reed",
    units: "meter",
    seed: 4,
    structure: {
      levels,
      axis: { x: 0, y: 1, z: 0 },
      length: 2,
      radius: 0.1,
      lengthRatio: 0.5,
      radiusRatio: 0.5,
      children: [{ id: "up", direction: { x: 0, y: 1, z: 0 }, offset: 1 }],
      directionJitter: 0,
      lengthJitter: 0,
      gravitropism: 0,
    },
    growth: { stage, onset: 0 },
    pruning,
    foliage: null,
    budget: { maxBranches, maxLeaves: 0 },
  };
}

test("grows the full trunk at stage one and bounds it", () => {
  assert.deepEqual(growPlanting(recipe(1, 1)), {
    domain: "reed",
    stage: 1,
    branches: [
      {
        id: "trunk",
        parent: null,
        level: 0,
        start: { x: 0, y: 0, z: 0 },
        end: { x: 0, y: 2, z: 0 },
        radiusStart: 0.1,
        radiusEnd: 0.05,
        pruned: false,
      },
    ],
    leaves: [],
    bounds: { min: { x: -0.1, y: 0, z: -0.1 }, max: { x: 0.1, y: 2, z: 0.1 } },
  } satisfies IAutoMoviePlantingState);
});

test("extends by the stage and grows nothing at stage zero", () => {
  assert.deepEqual(growPlanting(recipe(1, 0.5)).branches[0]!.end, { x: 0, y: 1, z: 0 });
  const bare: IAutoMoviePlantingState = growPlanting(recipe(1, 0));
  assert.deepEqual(bare.branches, []);
  assert.equal(bare.bounds, null);
});

test("cuts a branch where it leaves the pruning box", () => {
  const trunk = growPlanting(
    recipe(1, 1, {
      kind: "box",
      min: { x: -1, y: -1, z: -1 },
      max: { x: 1, y: 1.5, z: 1 },
    }),
  ).branches[0]!;
  assert.deepEqual(trunk.end, { x: 0, y: 1.5, z: 0 });
  assert.equal(trunk.pruned, true);
});

test("grows a child from its offset along the parent at the length ratio", () => {
  const [trunk, child] = growPlanting(recipe(2, 1)).branches;
  assert.equal(trunk!.id, "trunk");
  assert.deepEqual(child, {
    id: "trunk/up",
    parent: "trunk",
    level: 1,
    start: { x: 0, y: 2, z: 0 },
    end: { x: 0, y: 3, z: 0 },
    radiusStart: 0.05,
    radiusEnd: 0.025,
    pruned: false,
  });
});

test("grows no child past a pruned parent's cut", () => {
  // The child emerges at 2 m, beyond the 1.5 m the trunk keeps.
  const branches = growPlanting(
    recipe(2, 1, {
      kind: "box",
      min: { x: -1, y: -1, z: -1 },
      max: { x: 1, y: 1.5, z: 1 },
    }),
  ).branches;
  assert.deepEqual(branches.map((branch) => branch.id), ["trunk"]);
});

test("refuses the first branch past the declared cap", () => {
  assert.throws(() => growPlanting(recipe(2, 1, { kind: "none" }, 1)), {
    message: 'planting "reed" exceeded its declared cap of 1 branches',
  });
});
