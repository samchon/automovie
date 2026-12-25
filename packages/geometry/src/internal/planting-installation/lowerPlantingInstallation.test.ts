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
  growth: {
    seed: 1,
    first: "trunk",
    radius: 0.05,
    rounds: 1,
    limbs: { trunk: { length: 1, taper: 0.5, gnarl: 0, twist: 0, sections: 1 } },
  },
  organs: [],
  budget: { maxBranches: 1, maxOrgans: 0 },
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

const seedless: IAutoMoviePlantingDomain = { ...stem, growth: { ...stem.growth, seed: 0.5 } };

test("runs nothing for an invalid recipe and an invalid cluster", () => {
  assert.deepEqual(
    lowerPlantingInstallation({ installation: pot, cluster: { ...bed, count: 0 }, domain: seedless }),
    notRun('planting recipe "stem" did not validate, so nothing was grown; planting cluster "bed" did not validate, so nothing was arranged'),
  );
});

test("keeps the plant of an invalid cluster and the arrangement of an invalid recipe", () => {
  const whole: IAutoMoviePlantingFrame = lowerPlantingInstallation({ installation: pot, cluster: bed, domain: stem });
  assert.deepEqual(lowerPlantingInstallation({ installation: pot, cluster: { ...bed, count: 0 }, domain: stem }), {
    ...whole,
    analysis: { ...whole.analysis, reason: 'planting cluster "bed" did not validate, so nothing was arranged' },
    arrangement: null,
  });
  assert.deepEqual(lowerPlantingInstallation({ installation: pot, cluster: bed, domain: seedless }), {
    ...whole,
    analysis: { ...whole.analysis, reason: 'planting recipe "stem" did not validate, so nothing was grown' },
    plant: null,
  });
});

test("arranges the members that find a place and tells the rest", () => {
  const frame: IAutoMoviePlantingFrame = lowerPlantingInstallation({ installation: pot, cluster: { ...bed, minSpacing: 0.5 }, domain: stem });
  assert.deepEqual([frame.analysis.status, frame.analysis.reason], ["derived", '1 of 2 members of planting cluster "bed" found no place']);
  assert.deepEqual([frame.arrangement?.placements.length, frame.arrangement?.rejected], [1, 1]);
});

test("derives one branching structure that every lobby member instances", () => {
  const frame: IAutoMoviePlantingFrame = lowerPlantingInstallation({ installation: plantingInstallation(), cluster: plantingCluster(), domain: plantingRecipe() });
  assert.deepEqual([frame.installation, frame.analysis.kind, frame.analysis.status, frame.analysis.reason], ["lobby-planting", "planting", "derived", null]);
  assert.deepEqual([frame.plant?.branches.length, frame.arrangement?.placements.length], [7, 6]);
});

test("grows organs that outgrow their cap up to that cap and tells it", () => {
  const frame: IAutoMoviePlantingFrame = lowerPlantingInstallation({
    installation: plantingInstallation(),
    cluster: plantingCluster(),
    domain: plantingRecipe({ organs: [{ id: "leaf", density: 4, minLevel: 1, size: { x: 0.05, y: 0.1, z: 0.05 }, scaleJitter: 0, rollJitter: 0 }], budget: { maxBranches: 64, maxOrgans: 2 } }),
  });
  assert.equal(frame.analysis.status, "derived");
  assert.equal(frame.plant?.branches.length, 7);
  assert.equal(frame.plant?.organs[0]?.places.length, 2);
  assert.deepEqual(frame.plant?.findings?.map(({ path }) => path), ["$input.budget.maxOrgans"]);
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
