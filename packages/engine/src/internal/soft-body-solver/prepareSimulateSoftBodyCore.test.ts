import type {
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftBodyState,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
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
