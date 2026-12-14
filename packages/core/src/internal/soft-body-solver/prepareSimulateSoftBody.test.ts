import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftBodyState,
} from "@automovie/interface";

import { validateSoftBodyDomain } from "../soft-body-validation/validateSoftBodyDomain";
import { softPanel } from "../test/engine/softPanel";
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

test("drives a translating sheet by its start-of-step air speed and replays on a reverse seek", () => {
  // A weightless, unconstrained 1 m square of two triangles at y = 2 whose
  // mass is proportional to incidence, so every corner moves alike.
  const panel: IAutoMovieSoftBodyDomain = softPanel({ columns: 2, rows: 2, origin: { x: 0, y: 2, z: 0 }, spacing: { u: 1, v: 1 } });
  const domain: IAutoMovieSoftBodyDomain = {
    ...panel,
    solver: { ...panel.solver, gravity: { x: 0, y: 0, z: 0 }, stiffness: { structural: 0, shear: 0, bend: 0 } },
    mass: [1, 2, 2, 1],
    aerodynamics: { wind: { mean: { x: 0, y: 0, z: -2 } }, drag: 1, lift: 0, twoSided: false },
  };
  assert.ok(validateSoftBodyDomain({ domain }).success);
  const dt: number = domain.solver.fixedStepDuration;
  const rho: number = 1.225;
  const first: number = (rho * dt) / 3;
  const second: number = first + (rho * (2 - first) ** 2 * dt) / 12;
  const translate = prepareSimulateSoftBody(domain);
  const displaced = (state: IAutoMovieSoftBodyState, z: number): void =>
    state.positions.forEach((coordinate: number, i: number): void =>
      assert.ok(nclose(coordinate, domain.rest[i]! + (i % 3 === 2 ? z : 0), 1e-12), `coordinate ${i}`),
    );
  displaced(translate(2), -(first + second) * dt);
  displaced(translate(1), -first * dt);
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
