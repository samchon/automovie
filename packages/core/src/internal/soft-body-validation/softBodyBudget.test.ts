import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieSoftBodyDomain } from "@automovie/interface";

import { sewnSoftPanel } from "../test/engine/sewnSoftPanel";
import { XPBD_SOFT_COIL_TURNS, xpbdSoftCoil } from "../test/engine/xpbdSoftCord";
import { softBodyBudget } from "./softBodyBudget";

/** A 3 x 2 sheet on a one-metre grid. */
function sheet(): IAutoMovieSoftBodyDomain {
  return {
    version: 1,
    id: "flag",
    units: "meter",
    lattice: { columns: 3, rows: 2 },
    solver: {
      fixedStepDuration: 0.25,
      gravity: { x: 0, y: -9.8, z: 0 },
      drag: 0,
      iterations: 2,
      stiffness: { structural: 1, shear: 1, bend: 1 },
      referenceSpeed: 2,
      maxSteps: 10,
    },
    rest: [0, 0, 0, 1, 0, 0, 2, 0, 0, 0, 0, 1, 1, 0, 1, 2, 0, 1],
    mass: [1, 1, 1, 1, 1, 1],
    anchors: [],
    states: [],
    colliders: [],
    wind: null,
    selfCollision: false,
  };
}

test("counts a plain sheet's constraints, bytes and gathers", () => {
  // Two quads: four triangles, seven structural edges (2 x 2 + 3 x 1), four
  // shear diagonals and two column bends; 13 edges gathered twice per sweep.
  assert.deepEqual(softBodyBudget(sheet()), {
    domain: "flag",
    particles: 6,
    triangles: 4,
    structural: 7,
    shear: 4,
    bend: 2,
    dihedral: 0,
    tethers: 0,
    skinned: 0,
    skinWeights: 0,
    colliders: 0,
    stateBytes: 288,
    maxSteps: 10,
    worstCaseGathers: 2 * 13 * 2 * 10,
    worstCaseSelfContactPairs: 0,
    travel: 0.5,
  });
});

test("replaces distance bends with dihedral hinges when declared", () => {
  const domain: IAutoMovieSoftBodyDomain = sheet();
  domain.solver.compliance = { structural: 0, shear: 0, bend: 0, dihedral: 0 };
  const budget = softBodyBudget(domain);
  // Two quad hinges, one hinge across the row seam, none across a column.
  assert.equal(budget.dihedral, 3);
  assert.equal(budget.bend, 0);
  assert.equal(budget.worstCaseGathers, (2 * 11 + 4 * 3) * 2 * 10);
});

test("counts an indexed panel's faces, edges and hinges around its openings", () => {
  const budget = softBodyBudget(sewnSoftPanel());
  // 15 quads minus 2 openings = 13 quads: 26 faces, 51 edges, 27 hinges.
  assert.deepEqual([budget.particles, budget.triangles, budget.structural, budget.dihedral], [24, 26, 51, 27]);
});

test("budgets every non-adjacent segment pair of a self-colliding cord per sweep and step", () => {
  const coil: IAutoMovieSoftBodyDomain = xpbdSoftCoil();
  const turns: number = XPBD_SOFT_COIL_TURNS;
  assert.equal(softBodyBudget(coil).worstCaseSelfContactPairs, (((turns - 1) * (turns - 2)) / 2) * coil.solver.iterations * coil.solver.maxSteps);
});

test("counts every self-contact candidate pair of a colliding sheet", () => {
  const domain: IAutoMovieSoftBodyDomain = {
    ...sheet(),
    selfCollision: true,
    contact: { thickness: 0.01, friction: 0 },
  };
  // Four triangles against three non-incident particles, and the nine
  // structural or diagonal-split edges paired: 2 * 2 * 3 + 9 * 8 / 2.
  assert.equal(softBodyBudget(domain).worstCaseSelfContactPairs, 48 * 2 * 10);
});
