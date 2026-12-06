import type {
  IAutoMovieSoftBodyBoundarySample,
  IAutoMovieSoftBodyDomain,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSoftBodyBoundaryIntegration } from "./prepareSoftBodyBoundaryIntegration";

/** Two free particles one metre apart, falling under gravity. */
function pair(
  solver: Partial<IAutoMovieSoftBodyDomain["solver"]> = {},
): IAutoMovieSoftBodyDomain {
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
      maxSteps: 100,
      ...solver,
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

/** An empty boundary sample of one absolute step. */
function sample(step: number): IAutoMovieSoftBodyBoundarySample {
  return { step, anchors: [], capsules: [] };
}

test("refuses an initial sample that does not name step zero", () => {
  assert.throws(
    () => prepareSoftBodyBoundaryIntegration(pair(), null, [])(sample(1)),
    { message: 'soft body "pair" moving boundary[0] must name absolute step 0' },
  );
});

test("advances one fixed step a sample and reads the state", () => {
  const run = prepareSoftBodyBoundaryIntegration(pair(), null, [])(sample(0));
  assert.equal(run.step, 0);
  assert.deepEqual(Array.from(run.read().positions), [0, 0, 0, 1, 0, 0]);
  run.advance(sample(1));
  assert.equal(run.step, 1);
  // One semi-implicit Euler step: y = g dt^2.
  assert.equal(run.read().positions[1], -9.8 * 0.01 * 0.01);
});

test("refuses a step past the budget and a mismatched sample without spoiling the run", () => {
  const run = prepareSoftBodyBoundaryIntegration(
    pair({ maxSteps: 1 }),
    null,
    [],
  )(sample(0));
  assert.throws(() => run.advance(sample(5)), {
    message: 'soft body "pair" moving boundary[1] must name absolute step 1',
  });
  run.advance(sample(1));
  assert.throws(() => run.advance(sample(2)), {
    message:
      'soft body "pair" cannot be seeked to step 2: the declared budget stops at 1',
  });
  assert.equal(run.read().step, 1);
});

test("refuses every later call after a step fails part-way", () => {
  // At dt = 1 s the first step reaches v = -1.5e308; the second doubles it
  // past the largest binary64 and the prediction overflows.
  const run = prepareSoftBodyBoundaryIntegration(
    pair({ fixedStepDuration: 1, gravity: { x: 0, y: -1.5e308, z: 0 } }),
    null,
    [],
  )(sample(0));
  run.advance(sample(1), null, true);
  const overflow = { message: 'soft body "pair" overflowed binary64 at step 2' };
  assert.throws(() => run.advance(sample(2)), overflow);
  assert.throws(() => run.read(), overflow);
  assert.throws(() => run.rewind(), overflow);
  assert.throws(() => run.advance(sample(2)), overflow);
});

test("rewinds a saved advance to the step before it", () => {
  const run = prepareSoftBodyBoundaryIntegration(pair(), null, [])(sample(0));
  run.advance(sample(1), null, true);
  run.rewind();
  assert.equal(run.step, 0);
  assert.deepEqual(Array.from(run.read().positions), [0, 0, 0, 1, 0, 0]);
});

test("requires each registered external capsule in every sample", () => {
  assert.throws(
    () =>
      prepareSoftBodyBoundaryIntegration(pair(), null, ["shin"])(sample(0)),
    {
      message:
        'soft body "pair" moving boundary[0] is missing registered capsule "shin"',
    },
  );
});
