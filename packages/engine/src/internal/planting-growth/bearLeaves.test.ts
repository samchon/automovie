import type {
  IAutoMoviePlantingDomain,
  IAutoMoviePlantingFoliage,
  IAutoMoviePlantingLeaf,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { bearLeaves } from "./bearLeaves";

function recipe(foliage: IAutoMoviePlantingFoliage | null): IAutoMoviePlantingDomain {
  return {
    version: 1,
    id: "shrub",
    units: "meter",
    seed: 3,
    structure: {
      levels: 1,
      axis: { x: 0, y: 1, z: 0 },
      length: 1,
      radius: 0.05,
      lengthRatio: 0.5,
      radiusRatio: 0.5,
      children: [{ id: "a", direction: { x: 1, y: 1, z: 0 }, offset: 1 }],
      directionJitter: 0,
      lengthJitter: 0,
      gravitropism: 0,
    },
    growth: { stage: 1, onset: 0 },
    pruning: { kind: "none" },
    foliage,
    budget: { maxBranches: 10, maxLeaves: 60 },
  };
}

const still: IAutoMoviePlantingFoliage = {
  density: 2,
  minLevel: 0,
  size: { x: 0.1, y: 0.2, z: 0.01 },
  scaleJitter: 0,
  rollJitter: 0,
};

function bear(
  foliage: IAutoMoviePlantingFoliage | null,
  length: number,
  room: number = 10,
  level: number = 0,
): IAutoMoviePlantingLeaf[] {
  return bearLeaves({
    domain: recipe(foliage),
    branch: "trunk",
    level,
    key: 5,
    base: { x: 0, y: 0, z: 0 },
    axis: { x: 0, y: 1, z: 0 },
    length,
    room,
  });
}

test("bears floor(density * length) leaves at the centres of equal spans", () => {
  const leaves: IAutoMoviePlantingLeaf[] = bear(still, 1);
  assert.deepEqual(
    leaves.map((leaf) => [leaf.id, leaf.branch, leaf.translation, leaf.scale]),
    [
      ["trunk:leaf#0", "trunk", { x: 0, y: 0.25, z: 0 }, { x: 0.1, y: 0.2, z: 0.01 }],
      ["trunk:leaf#1", "trunk", { x: 0, y: 0.75, z: 0 }, { x: 0.1, y: 0.2, z: 0.01 }],
    ],
  );
  assert.deepEqual(
    bear(still, 0.9).map((leaf) => leaf.translation),
    [{ x: 0, y: 0.45, z: 0 }],
  );
});

test("aligns an upright leaf without roll to identity", () => {
  // Along +y the alignment is identity, and zero roll jitter is identity.
  for (const leaf of bear(still, 1)) {
    const { x, y, z, w } = leaf.rotation;
    assert.ok(x === 0 && y === 0 && z === 0 && w === 1, JSON.stringify(leaf.rotation));
  }
});

test("bears nothing without foliage or below the foliage level", () => {
  assert.deepEqual(bear(null, 1), []);
  assert.deepEqual(bear({ ...still, minLevel: 1 }, 1), []);
});

test("refuses the first leaf past the remaining room", () => {
  assert.throws(() => bear(still, 1, 1), {
    message: 'planting "shrub" exceeded its declared cap of 60 leaves',
  });
  assert.equal(bear(still, 1, 2).length, 2);
});
