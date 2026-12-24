import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMoviePlantingCluster,
  IAutoMoviePlantingDomain,
  IAutoMoviePlantingFrame,
  IAutoMoviePlantingInstallation,
} from "@automovie/interface";

import { plantingCluster } from "../test/render/plantingCluster";
import { plantingInstallation } from "../test/render/plantingInstallation";
import { plantingRecipe } from "../test/render/plantingRecipe";
import { lowerPlantingInstallation } from "./lowerPlantingInstallation";

const stem: IAutoMoviePlantingDomain = {
  version: 1,
  id: "stem",
  units: "meter",
  seed: 1,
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
  foliage: null,
  budget: { maxBranches: 1, maxLeaves: 0 },
};

const bed: IAutoMoviePlantingCluster = {
  id: "bed",
  domain: "stem",
  count: 2,
  anchor: { x: 3, y: 0, z: 0 },
  extent: { x: 0, z: 0 },
  seed: 2,
  minSpacing: 0,
  scale: { min: { x: 1, y: 1, z: 1 }, max: { x: 1, y: 1, z: 1 } },
  yawJitter: 0,
};

const pot: IAutoMoviePlantingInstallation = {
  id: "pot",
  environment: "house",
  space: "room",
  cluster: "bed",
  kind: "potted",
  support: { kind: "boundary", boundary: "wall" },
  branchMaterial: null,
  leafMaterial: null,
  irrigation: null,
};

function notRun(reason: string): IAutoMoviePlantingFrame {
  return {
    installation: "pot",
    analysis: { domain: "stem", kind: "planting", status: "not-run", reason, unsupported: [] },
    plant: null,
    arrangement: null,
  };
}

test("grows and arranges a matching, valid triple", () => {
  const frame: IAutoMoviePlantingFrame = lowerPlantingInstallation({
    installation: pot,
    cluster: bed,
    domain: stem,
  });
  assert.equal(frame.installation, "pot");
  assert.deepEqual(frame.analysis, {
    domain: "stem",
    kind: "planting",
    status: "derived",
    reason: null,
    unsupported: [],
  });
  assert.deepEqual(
    frame.plant?.branches.map((branch) => [branch.id, branch.end]),
    [["trunk", { x: 0, y: 1, z: 0 }]],
  );
  assert.deepEqual(
    frame.arrangement?.placements.map((placement) => placement.translation),
    [
      { x: 3, y: 0, z: 0 },
      { x: 3, y: 0, z: 0 },
    ],
  );
});

test("runs nothing for an invalid recipe, checked before the cluster", () => {
  assert.deepEqual(
    lowerPlantingInstallation({
      installation: pot,
      cluster: { ...bed, count: 0 },
      domain: { ...stem, seed: 0.5 },
    }),
    notRun('planting recipe "stem" did not validate, so nothing was grown'),
  );
});

test("runs nothing for an invalid cluster", () => {
  assert.deepEqual(
    lowerPlantingInstallation({ installation: pot, cluster: { ...bed, count: 0 }, domain: stem }),
    notRun('planting cluster "bed" did not validate, so nothing was arranged'),
  );
});

test("derives one branching structure that every lobby member instances", () => {
  const frame: IAutoMoviePlantingFrame = lowerPlantingInstallation({ installation: plantingInstallation(), cluster: plantingCluster(), domain: plantingRecipe() });
  assert.deepEqual([frame.installation, frame.analysis.kind, frame.analysis.status, frame.analysis.reason], ["lobby-planting", "planting", "derived", null]);
  assert.deepEqual([frame.plant?.branches.length, frame.arrangement?.placements.length], [7, 6]);
});

test("grows foliage that outgrows its leaf cap up to that cap and tells it", () => {
  const frame: IAutoMoviePlantingFrame = lowerPlantingInstallation({
    installation: plantingInstallation(),
    cluster: plantingCluster(),
    domain: plantingRecipe({ foliage: { density: 4, minLevel: 1, size: { x: 0.05, y: 0.1, z: 0.05 }, scaleJitter: 0, rollJitter: 0 }, budget: { maxBranches: 64, maxLeaves: 2 } }),
  });
  assert.equal(frame.analysis.status, "derived");
  assert.equal(frame.plant?.branches.length, 7);
  assert.equal(frame.plant?.leaves.length, 2);
  assert.deepEqual(frame.plant?.findings?.map(({ path }) => path), ["$input.budget.maxLeaves"]);
});

test("runs nothing for a cluster of another recipe or an installation of another cluster", () => {
  assert.deepEqual(
    lowerPlantingInstallation({ installation: pot, cluster: { ...bed, domain: "fern" }, domain: stem }),
    notRun('planting cluster "bed" grows recipe "fern", not the supplied "stem"'),
  );
  assert.deepEqual(
    lowerPlantingInstallation({ installation: { ...pot, cluster: "row" }, cluster: bed, domain: stem }),
    notRun('planting installation "pot" places cluster "row", not the supplied "bed"'),
  );
});
