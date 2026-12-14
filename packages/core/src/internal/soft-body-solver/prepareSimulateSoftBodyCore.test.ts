import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftBodyState,
  IAutoMovieVector3,
} from "@automovie/interface";

import { softPanel } from "../test/engine/softPanel";
import { prepareSimulateSoftBodyCore } from "./prepareSimulateSoftBodyCore";

/** Two free particles one metre apart, falling under gravity. */
function pair(): IAutoMovieSoftBodyDomain {
  return {
    version: 1,
    id: "pair",
    units: "meter",
    lattice: { columns: 2, rows: 1 },
    solver: {
      fixedStepDuration: 0.01,
      gravity: { x: 0, y: -9.8, z: 0 },
      drag: 0,
      iterations: 4,
      stiffness: { structural: 1, shear: 1, bend: 1 },
      referenceSpeed: 1,
      maxSteps: 2,
    },
    rest: [0, 0, 0, 1, 0, 0],
    mass: [1, 1],
    anchors: [],
    states: [],
    colliders: [],
    wind: null,
    selfCollision: false,
  };
}

test("integrates from rest to the absolute step it is asked for", () => {
  const simulate = prepareSimulateSoftBodyCore(pair(), null);
  const rest: IAutoMovieSoftBodyState = simulate(0, null);
  assert.equal(rest.step, 0);
  assert.deepEqual(Array.from(rest.positions), [0, 0, 0, 1, 0, 0]);
  // One semi-implicit Euler step: y = g dt^2.
  const one: IAutoMovieSoftBodyState = simulate(1, null);
  assert.equal(one.step, 1);
  assert.equal(one.positions[1], -9.8 * 0.01 * 0.01);
});

test("replays each read from rest, independent of earlier reads", () => {
  const simulate = prepareSimulateSoftBodyCore(pair(), null);
  const first: IAutoMovieSoftBodyState = simulate(1, null);
  simulate(2, null);
  const again: IAutoMovieSoftBodyState = simulate(1, null);
  assert.equal(again.step, 1);
  for (const [at, value] of first.positions.entries())
    assert.ok(Object.is(again.positions[at], value), `positions[${at}]`);
});

test("refuses a step beyond the budget before integrating", () => {
  assert.throws(() => prepareSimulateSoftBodyCore(pair(), null)(3, null), {
    message:
      'soft body "pair" cannot be seeked to step 3: the declared budget stops at 2',
  });
});

test("loads a tethered anchor with a settled one-sweep cord's weight, divided by the step's drag", () => {
  // Each step's prediction drops a free particle g dt^2 / (1 + dt drag) and the
  // constraints lift it back, so the anchor bears (rows - 1) m g / (1 + dt drag);
  // at one sweep the tethers carry the share the stretched edges leave.
  // Standard gravity, m/s^2 (CGPM 1901).
  const G: number = 9.80665;
  const [rows, dt, drag] = [6, 1 / 60, 10];
  const cord: IAutoMovieSoftBodyDomain = softPanel({
    columns: 1,
    rows,
    spacing: { u: 0.1, v: 0.1 },
    overrides: {
      solver: {
        fixedStepDuration: dt,
        gravity: { x: 0, y: -G, z: 0 },
        drag,
        iterations: 1,
        stiffness: { structural: 1, shear: 1, bend: 1 },
        compliance: { structural: 0, shear: 0, bend: 0 },
        referenceSpeed: 1,
        maxSteps: 600,
      },
      mass: new Array(rows).fill(1),
      anchors: [{ id: "top", particle: 0, position: null }],
      tethers: { distance: "geodesic", stretch: 1 },
    },
  });
  let last: IAutoMovieVector3 | undefined;
  prepareSimulateSoftBodyCore(cord, null)(600, null, {
    step: (_step, _positions, _velocities, held) => {
      last = held[0];
    },
  });
  const weight: number = ((rows - 1) * G) / (1 + dt * drag);
  assert.ok(last !== undefined && nclose(last.y, -weight, 1e-6 * weight) && nclose(last.x, 0, 1e-9) && nclose(last.z, 0, 1e-9));
});
