import type {
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftBodyState,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSimulateSoftBody } from "./prepareSimulateSoftBody";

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
      maxSteps: 100,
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

test("reads the rest pose at step zero", () => {
  const state: IAutoMovieSoftBodyState = prepareSimulateSoftBody(pair())(0);
  assert.equal(state.step, 0);
  assert.deepEqual(Array.from(state.positions), [0, 0, 0, 1, 0, 0]);
});

test("free-falls the pair one explicit step without moving boundaries", () => {
  // Semi-implicit Euler: v = g dt, y = v dt; the unit edge keeps its length.
  const state: IAutoMovieSoftBodyState = prepareSimulateSoftBody(pair())(1);
  const fall: number = -9.8 * 0.01 * 0.01;
  assert.equal(state.step, 1);
  assert.deepEqual(
    [state.positions[0], state.positions[2], state.positions[3]],
    [0, 0, 1],
  );
  assert.equal(state.positions[1], fall);
  assert.equal(state.positions[4], fall);
});

test("refuses body capsules when the replay is read, not when it is prepared", () => {
  const simulate: (step: number) => IAutoMovieSoftBodyState =
    prepareSimulateSoftBody({
      ...pair(),
      colliders: [
        {
          kind: "body-capsule",
          id: "forearm",
          actor: "hero",
          capsule: { from: "leftLowerArm", to: "leftHand", radius: 0.04 },
        },
      ],
    });
  assert.throws(() => simulate(0), {
    message:
      'soft body "pair" needs resolved moving boundaries for body capsules',
  });
});

test("refuses a skin when the replay is read", () => {
  const simulate: (step: number) => IAutoMovieSoftBodyState =
    prepareSimulateSoftBody({
      ...pair(),
      skin: {
        actor: "hero",
        particles: [
          {
            particle: 0,
            weights: [{ bone: "chest", weight: 1 }],
            maxDistance: 0.1,
          },
        ],
      },
    });
  assert.throws(() => simulate(0), {
    message: 'soft body "pair" needs resolved moving boundaries for its skin',
  });
});

test("admits a null skin as no skin", () => {
  const state: IAutoMovieSoftBodyState = prepareSimulateSoftBody({
    ...pair(),
    skin: null,
  })(0);
  assert.equal(state.step, 0);
});
