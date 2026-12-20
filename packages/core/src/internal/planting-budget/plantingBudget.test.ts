import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMoviePlantingCluster,
  IAutoMoviePlantingDomain,
} from "@automovie/interface";

import { AutoMovieGeometryPlantingGrowthOperations as SharedPlantingGrowth } from "@automovie/geometry";
const growPlanting = SharedPlantingGrowth.growPlanting;
import { plantingCluster } from "../test/render/plantingCluster";
import { plantingRecipe } from "../test/render/plantingRecipe";
const plantingBudget = SharedPlantingGrowth.plantingBudget;

/** Three levels of two children, foliage from level 1 at four leaves a metre. */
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
    foliage: {
      density: 4,
      minLevel: 1,
      size: { x: 0.1, y: 0.2, z: 0.01 },
      scaleJitter: 0,
      rollJitter: 0,
    },
    budget: { maxBranches: 50, maxLeaves: 60 },
  };
}

test("counts the complete tree's branches and leaves level by level", () => {
  // Branches 1 + 2 + 4. Leaves: level 1 bears 2 * floor(4 * 0.5), level 2
  // 4 * floor(4 * 0.25).
  assert.deepEqual(plantingBudget({ domain: recipe() }), {
    domain: "shrub",
    worstCaseBranches: 7,
    worstCaseLeaves: 8,
    maxBranches: 50,
    maxLeaves: 60,
    members: 1,
    worstCaseBranchInstances: 7,
    worstCaseLeafInstances: 8,
  });
});

test("measures leaves at the longest jittered reach", () => {
  // With jitter 1 every reach doubles per level: 2 * floor(4 * 2) + 4 * floor(4 * 2).
  assert.equal(plantingBudget({ domain: recipe(1) }).worstCaseLeaves, 48);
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
    attempts: 1,
    scale: { min: { x: 1, y: 1, z: 1 }, max: { x: 1, y: 1, z: 1 } },
    yawJitter: 0,
  };
  const budget = plantingBudget({ domain: recipe(), cluster });
  assert.equal(budget.members, 3);
  assert.equal(budget.worstCaseBranchInstances, 21);
  assert.equal(budget.worstCaseLeafInstances, 24);
});

test("counts exactly the leaves an unjittered recipe grows", () => {
  const leafed: IAutoMoviePlantingDomain = plantingRecipe({
    foliage: { density: 4, minLevel: 1, size: { x: 0.05, y: 0.1, z: 0.05 }, scaleJitter: 0, rollJitter: 0 },
  });
  assert.equal(plantingBudget({ domain: leafed }).worstCaseLeaves, growPlanting(leafed).leaves.length);
  assert.equal(plantingBudget({ domain: leafed, cluster: plantingCluster() }).worstCaseLeafInstances, 8 * 6);
  assert.equal(plantingBudget({ domain: plantingRecipe(), cluster: plantingCluster() }).worstCaseBranchInstances, 7 * 6);
});

test("bears no leaves without foliage", () => {
  assert.equal(
    plantingBudget({ domain: { ...recipe(), foliage: null } }).worstCaseLeaves,
    0,
  );
});
