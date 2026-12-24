import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMoviePlantingCluster,
  IAutoMoviePlantingDomain,
} from "@automovie/interface";

import { growPlant } from "../planting-growth/growPlant";
import { plantingCluster } from "../test/render/plantingCluster";
import { plantingRecipe } from "../test/render/plantingRecipe";
import { plantingBudget } from "./plantingBudget";

/** Three rounds of two limbs of half the size that bear four leaves a metre from level 1. */
function recipe(sections: number = 1, vary: number = 0): IAutoMoviePlantingDomain {
  return {
    version: 1,
    id: "shrub",
    units: "meter",
    growth: {
      seed: 1,
      first: "stem",
      radius: 0.05,
      rounds: 3,
      limbs: {
        stem: { length: 1, taper: 0.5, gnarl: 0, twist: 0, sections,
          bears: [{ limb: "stem", count: 2, start: 1, angle: 45, size: 0.5, vary: { size: vary } }] },
      },
    },
    organs: [
      {
        id: "leaf",
        density: 4,
        minLevel: 1,
        size: { x: 0.1, y: 0.2, z: 0.01 },
        scaleJitter: 0,
        rollJitter: 0,
      },
    ],
    budget: { maxBranches: 50, maxOrgans: 60 },
  };
}

test("counts the complete plant's branches and leaves round by round", () => {
  // Limbs 1 + 2 + 4. Leaves: level 1 bears 2 * floor(4 * 0.5), level 2
  // 4 * floor(4 * 0.25).
  assert.deepEqual(plantingBudget({ domain: recipe() }), {
    domain: "shrub",
    worstCaseBranches: 7,
    worstCaseOrgans: 8,
    maxBranches: 50,
    maxOrgans: 60,
    members: 1,
    worstCaseBranchInstances: 7,
    worstCaseOrganInstances: 8,
  });
  // Every section is a branch, and the leaves stay the limb's.
  const sectioned = plantingBudget({ domain: recipe(3) });
  assert.deepEqual([sectioned.worstCaseBranches, sectioned.worstCaseOrgans], [21, 8]);
});

test("measures leaves on the largest limb that the variation gives", () => {
  // Half as large again: 0.75 and 0.5625 m, so 2 * floor(3) + 4 * floor(2.25).
  assert.equal(plantingBudget({ domain: recipe(1, 0.5) }).worstCaseOrgans, 14);
});

test("multiplies by a cluster's members", () => {
  const cluster: IAutoMoviePlantingCluster = {
    id: "bed",
    domain: "shrub",
    count: 3,
    anchor: { x: 0, y: 0, z: 0 },
    extent: { x: 1, z: 1 },
    seed: 2,
    minSpacing: 0,
    scale: { min: { x: 1, y: 1, z: 1 }, max: { x: 1, y: 1, z: 1 } },
    yawJitter: 0,
  };
  const budget = plantingBudget({ domain: recipe(), cluster });
  assert.equal(budget.members, 3);
  assert.equal(budget.worstCaseBranchInstances, 21);
  assert.equal(budget.worstCaseOrganInstances, 24);
});

test("counts exactly the leaves that a recipe without draws grows", () => {
  const leafed: IAutoMoviePlantingDomain = plantingRecipe({
    organs: [{ id: "leaf", density: 4, minLevel: 1, size: { x: 0.05, y: 0.1, z: 0.05 }, scaleJitter: 0, rollJitter: 0 }],
  });
  assert.equal(plantingBudget({ domain: leafed }).worstCaseOrgans, growPlant(leafed).organs[0]!.places.length);
  assert.equal(plantingBudget({ domain: leafed, cluster: plantingCluster() }).worstCaseOrganInstances, 8 * 6);
  assert.equal(plantingBudget({ domain: plantingRecipe(), cluster: plantingCluster() }).worstCaseBranchInstances, 7 * 6);
});

test("adds what every organ asks and bears nothing without any", () => {
  const [leaf] = recipe().organs;
  // Two fruits a metre from the first limb on: floor(2 * 1) + 2 * floor(2 * 0.5) + 4 * floor(2 * 0.25).
  const fruit = { ...leaf!, id: "fruit", density: 2, minLevel: 0 };
  assert.equal(plantingBudget({ domain: { ...recipe(), organs: [leaf!, fruit] } }).worstCaseOrgans, 8 + 4);
  assert.equal(
    plantingBudget({ domain: { ...recipe(), organs: [] } }).worstCaseOrgans,
    0,
  );
});
