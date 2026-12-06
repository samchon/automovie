import type {
  IAutoMovieSoftBodyBoundarySample,
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftBodyState,
} from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSimulateSoftBodyWithBoundaries } from "./prepareSimulateSoftBodyWithBoundaries";

/** A pair whose particle 0 is a moving anchor on the left hand. */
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
      maxSteps: 100,
    },
    rest: [0, 0, 0, 1, 0, 0],
    mass: [1, 1],
    anchors: [
      {
        id: "hand",
        particle: 0,
        position: null,
        binding: {
          kind: "actor-bone",
          actor: "hero",
          bone: "leftHand",
          offset: { x: 0, y: 0, z: 0 },
        },
      },
    ],
    states: [],
    colliders: [],
    wind: null,
    selfCollision: false,
  };
}

/** A sample holding the anchor at (0, y, 0). */
function sample(step: number, y: number = 0): IAutoMovieSoftBodyBoundarySample {
  return {
    step,
    anchors: [{ particle: 0, position: { x: 0, y, z: 0 } }],
    capsules: [],
  };
}

test("starts the anchor at its step-zero target", () => {
  const state: IAutoMovieSoftBodyState =
    prepareSimulateSoftBodyWithBoundaries(pair())(0, [sample(0, 0.5)]);
  assert.equal(state.step, 0);
  assert.deepEqual(Array.from(state.positions), [0, 0.5, 0, 1, 0, 0]);
});

test("holds the anchor at each step's target while the free end falls", () => {
  const state: IAutoMovieSoftBodyState =
    prepareSimulateSoftBodyWithBoundaries(pair())(1, [sample(0), sample(1)]);
  assert.equal(state.step, 1);
  assert.deepEqual(Array.from(state.positions.slice(0, 3)), [0, 0, 0]);
  // The free end predicts (1, g dt^2, 0); the stiff edge to the held end
  // projects it back onto the unit circle around the anchor.
  const fall: number = -9.8 * 0.01 * 0.01;
  const length: number = Math.hypot(1, fall);
  assert.ok(nclose(state.positions[3]!, 1 / length, 1e-15));
  assert.ok(nclose(state.positions[4]!, fall / length, 1e-15));
  assert.equal(state.positions[5], 0);
});

test("needs exactly one sample for every step through the target", () => {
  const simulate = prepareSimulateSoftBodyWithBoundaries(pair());
  for (const boundaries of [[sample(0)], [sample(0), sample(1), sample(2)]])
    assert.throws(() => simulate(1, boundaries), {
      message:
        'soft body "pair" needs one moving boundary for every step from 0 through 1',
    });
});

test("validates each sample at its own index before integrating", () => {
  assert.throws(
    () =>
      prepareSimulateSoftBodyWithBoundaries(pair())(1, [sample(0), sample(0)]),
    { message: 'soft body "pair" moving boundary[1] must name absolute step 1' },
  );
  assert.throws(
    () =>
      prepareSimulateSoftBodyWithBoundaries(pair())(0, [
        { step: 0, anchors: [], capsules: [] },
      ]),
    {
      message:
        'soft body "pair" moving boundary[0] is missing authored moving anchor particle 0',
    },
  );
});
