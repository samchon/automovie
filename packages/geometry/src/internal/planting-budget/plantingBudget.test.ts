import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMoviePlantingCluster,
  IAutoMoviePlantingDomain,
} from "@automovie/interface";

import { growPlanting } from "../planting-growth/growPlanting";
import { plantingCluster } from "../test/render/plantingCluster";
import { plantingRecipe } from "../test/render/plantingRecipe";
import { plantingBudget } from "./plantingBudget";

/** Three levels of two children that bear four leaves a metre from level 1. */
function recipe(lengthJitter: number = 0): IAutoMoviePlantingDomain {
  return {
    version: 1,
    id: "shrub",
    units: "meter",
    seed: 1,
    structure: {
      levels: 3,
      axis: { x: 0, y: 1, z: 0 },
      length: 1,
      radius: 0.05,
      lengthRatio: 0.5,
      radiusRatio: 0.5,
      children: [
        { id: "a", direction: { x: 1, y: 1, z: 0 }, offset: 1 },
        { id: "b", direction: { x: -1, y: 1, z: 0 }, offset: 1 },
      ],
      directionJitter: 0,
      lengthJitter,
      gravitropism: 0,
    },
    growth: { stage: 1, onset: 0 },
    pruning: { kind: "none" },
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

test("counts the complete tree's branches and leaves level by level", () => {
  // Branches 1 + 2 + 4. Leaves: level 1 bears 2 * floor(4 * 0.5), level 2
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
});

test("measures leaves at the longest jittered reach", () => {
  // With jitter 1 every reach doubles per level: 2 * floor(4 * 2) + 4 * floor(4 * 2).
  assert.equal(plantingBudget({ domain: recipe(1) }).worstCaseOrgans, 48);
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

test("counts exactly the leaves an unjittered recipe grows", () => {
  const leafed: IAutoMoviePlantingDomain = plantingRecipe({
    organs: [{ id: "leaf", density: 4, minLevel: 1, size: { x: 0.05, y: 0.1, z: 0.05 }, scaleJitter: 0, rollJitter: 0 }],
  });
  assert.equal(plantingBudget({ domain: leafed }).worstCaseOrgans, growPlanting(leafed).organs[0]!.places.length);
  assert.equal(plantingBudget({ domain: leafed, cluster: plantingCluster() }).worstCaseOrganInstances, 8 * 6);
  assert.equal(plantingBudget({ domain: plantingRecipe(), cluster: plantingCluster() }).worstCaseBranchInstances, 7 * 6);
});

test("adds what every organ asks and bears nothing without any", () => {
  const [leaf] = recipe().organs;
  // Two fruits a metre from the trunk on: floor(2 * 1) + 2 * floor(2 * 0.5) + 4 * floor(2 * 0.25).
  const fruit = { ...leaf!, id: "fruit", density: 2, minLevel: 0 };
  assert.equal(plantingBudget({ domain: { ...recipe(), organs: [leaf!, fruit] } }).worstCaseOrgans, 8 + 4);
  assert.equal(
    plantingBudget({ domain: { ...recipe(), organs: [] } }).worstCaseOrgans,
    0,
  );
});
