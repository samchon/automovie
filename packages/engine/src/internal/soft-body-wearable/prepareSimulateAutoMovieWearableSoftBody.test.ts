import type {
  IAutoMovieResolvedBone,
  IAutoMovieSoftAnchor,
  IAutoMovieSoftBodyDomain,
  IAutoMovieWearableSoftFrame,
  IAutoMovieWearableSoftResult,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSimulateAutoMovieWearableSoftBody } from "./prepareSimulateAutoMovieWearableSoftBody";

const identity = { x: 0, y: 0, z: 0, w: 1 };

/** A pair whose particle 0 is the given anchor. */
function pair(
  anchors: IAutoMovieSoftAnchor[],
  colliders: IAutoMovieSoftBodyDomain["colliders"] = [],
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
    },
    rest: [0, 0, 0, 1, 0, 0],
    mass: [1, 1],
    anchors,
    states: [],
    colliders,
    wind: null,
    selfCollision: false,
  };
}

const latch: IAutoMovieSoftAnchor = {
  id: "latch",
  particle: 0,
  position: null,
  binding: { kind: "node", node: "door", offset: { x: 0, y: 0, z: 0 } },
};

/** A frame placing the door at height `y`. */
function door(step: number, y: number): IAutoMovieWearableSoftFrame {
  return {
    step,
    nodes: [
      { node: "door", worldPosition: { x: 0, y, z: 0 }, worldRotation: identity },
    ],
    actors: [],
  };
}

function bone(name: IAutoMovieResolvedBone["bone"], x: number, y: number): IAutoMovieResolvedBone {
  return {
    bone: name,
    localRotation: identity,
    worldPosition: { x, y, z: 0 },
    worldRotation: identity,
  };
}

test("refuses a subject outside the declared budget when prepared", () => {
  assert.throws(
    () =>
      prepareSimulateAutoMovieWearableSoftBody({
        domain: pair([latch]),
        subjectIndex: 1,
        maxSubjects: 1,
      }),
    {
      message:
        "wearable soft subject index 1 exceeds the declared 1-subject budget",
    },
  );
});

test("resolves a node anchor and counts its boundary records", () => {
  const result: IAutoMovieWearableSoftResult =
    prepareSimulateAutoMovieWearableSoftBody({
      domain: pair([latch]),
      subjectIndex: 0,
      maxSubjects: 2,
    })({ step: 0, frames: [door(0, 0.5)] });
  assert.deepEqual(Array.from(result.state.positions), [0, 0.5, 0, 1, 0, 0]);
  assert.deepEqual(result.budget, {
    subjectIndex: 0,
    maxSubjects: 2,
    anchorsPerStep: 1,
    capsulesPerStep: 0,
    bonesPerStep: 0,
    boundaryRecords: 1,
  });
});

test("reads one actor for a bone anchor and a body capsule of the same actor", () => {
  // The hand anchor sits on the upper arm (index 10); the capsule spans it to
  // the lower arm (index 11), 5 m away from the cloth.
  const result: IAutoMovieWearableSoftResult =
    prepareSimulateAutoMovieWearableSoftBody({
      domain: pair(
        [
          {
            id: "hand",
            particle: 0,
            position: null,
            binding: {
              kind: "actor-bone",
              actor: "hero",
              bone: "leftUpperArm",
              offset: { x: 0, y: 0, z: 0 },
            },
          },
        ],
        [
          {
            kind: "body-capsule",
            id: "forearm",
            actor: "hero",
            capsule: { from: "leftUpperArm", to: "leftLowerArm", radius: 0.04 },
          },
        ],
      ),
      subjectIndex: 0,
      maxSubjects: 1,
    })({
      step: 1,
      frames: [0, 1].map(
        (step: number): IAutoMovieWearableSoftFrame => ({
          step,
          nodes: [],
          actors: [
            { actor: "hero", bones: [bone("leftUpperArm", 0, 0), bone("leftLowerArm", 0, 5)] },
          ],
        }),
      ),
    });
  assert.equal(result.state.step, 1);
  assert.deepEqual(Array.from(result.state.positions.slice(0, 3)), [0, 0, 0]);
  assert.deepEqual(result.budget, {
    subjectIndex: 0,
    maxSubjects: 1,
    anchorsPerStep: 1,
    capsulesPerStep: 1,
    bonesPerStep: 0,
    boundaryRecords: 4,
  });
});

test("refuses a negative step and frames that do not cover every step", () => {
  const simulate = prepareSimulateAutoMovieWearableSoftBody({
    domain: pair([latch]),
    subjectIndex: 0,
    maxSubjects: 1,
  });
  assert.throws(() => simulate({ step: -1, frames: [] }), {
    message: "wearable soft step must be a non-negative integer",
  });
  assert.throws(() => simulate({ step: 1, frames: [door(0, 0)] }), {
    message: "wearable soft solve needs primary-motion frames 0 through 1",
  });
  assert.throws(() => simulate({ step: 1, frames: [door(0, 0), door(0, 0)] }), {
    message: "wearable soft frame[1] must name absolute step 1",
  });
});

test("refuses a domain without any moving boundary when it is read", () => {
  const simulate = prepareSimulateAutoMovieWearableSoftBody({
    domain: pair([]),
    subjectIndex: 0,
    maxSubjects: 1,
  });
  assert.throws(() => simulate({ step: 0, frames: [door(0, 0)] }), {
    message:
      'soft body "pair" declares no moving boundary; use the static solver',
  });
});

test("refuses an actor frame that repeats a bone the anchor reads", () => {
  const simulate = prepareSimulateAutoMovieWearableSoftBody({
    domain: pair([
      {
        id: "brim",
        particle: 0,
        position: null,
        binding: {
          kind: "actor-bone",
          actor: "hero",
          bone: "head",
          offset: { x: 0, y: 0, z: 0 },
        },
      },
    ]),
    subjectIndex: 0,
    maxSubjects: 1,
  });
  assert.throws(
    () =>
      simulate({
        step: 0,
        frames: [
          {
            step: 0,
            nodes: [],
            actors: [{ actor: "hero", bones: [bone("head", 0, 1.6), bone("head", 0, 1.7)] }],
          },
        ],
      }),
    { message: 'wearable soft frame[0] repeats bone "head"' },
  );
});
