import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieSoftAnchor,
  IAutoMovieSoftBodyDomain,
  IAutoMovieVector3,
  IAutoMovieWearableSoftFrame,
  IAutoMovieWearableSoftResult,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { softBodyParticleDistance } from "../soft-body-lattice/softBodyParticleDistance";
import { validateSoftBodyDomain } from "../soft-body-validation/validateSoftBodyDomain";
import { chestBone, chestSoftSkin } from "../test/engine/chestSoftSkin";
import { softPanel } from "../test/engine/softPanel";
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

test("keeps a sheet pulled onto a lifting, turning chest outside every back-stop sphere, even under an arm's capsule", () => {
  // Standard gravity, m/s^2 (CGPM 1901).
  const G: number = 9.80665;
  const [columns, rows, steps, radius] = [3, 3, 30, 40];
  const bind: IAutoMovieVector3 = { x: 0, y: 0.8, z: 0 };
  // Flat 0.1 m over the chest, +x cross -z pointing up, away from the body.
  const base: IAutoMovieSoftBodyDomain = softPanel({
    columns,
    rows,
    spacing: { u: 0.1, v: 0.1 },
    origin: { x: -0.1, y: 0.9, z: 0.1 },
    axisU: { x: 1, y: 0, z: 0 },
    axisV: { x: 0, y: 0, z: -1 },
    overrides: {
      solver: {
        fixedStepDuration: 1 / 60,
        gravity: { x: 0, y: -4 * G, z: 0 },
        drag: 0,
        iterations: 4,
        stiffness: { structural: 1, shear: 1, bend: 1 },
        compliance: { structural: 0, shear: 0, bend: 1e-2 },
        referenceSpeed: 4,
        maxSteps: steps,
      },
    },
  });
  // The chest lifts 0.05 m and turns 20 degrees about x over ten steps.
  const tilt = AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  const chest = (step: number): IAutoMovieResolvedBone => {
    const ramp: number = Math.min(1, step / 10);
    return chestBone({ x: 0, y: bind.y + 0.05 * ramp, z: 0 }, tilt(20 * ramp));
  };
  /** A point in the chest's frame at a step, in the world. */
  const onChest = (step: number, local: IAutoMovieVector3): IAutoMovieVector3 => {
    const { worldPosition, worldRotation } = chest(step);
    const moved: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(worldRotation, local);
    return { x: worldPosition.x + moved.x, y: worldPosition.y + moved.y, z: worldPosition.z + moved.z };
  };
  // An arm lies across the middle column, its capsule's underside 0.03 m below the skinned surface.
  const armRadius: number = 0.05;
  const frames: IAutoMovieWearableSoftFrame[] = Array.from({ length: steps + 1 }, (_, step) => ({
    step,
    nodes: [],
    actors: [
      {
        actor: "actor",
        bones: [
          chest(step),
          ...(["leftUpperArm", "leftLowerArm"] as const).map((name, end): IAutoMovieResolvedBone => ({
            bone: name,
            localRotation: chest(step).worldRotation,
            worldPosition: onChest(step, { x: 0, y: 0.1 + armRadius - 0.03, z: end === 0 ? 0.15 : -0.15 }),
            worldRotation: chest(step).worldRotation,
          })),
        ],
      },
    ],
  }));
  /** The deepest any particle reaches into its back-stop sphere over the run, metres. */
  const depth = (backStop: boolean, arm: boolean): number => {
    const skin = chestSoftSkin(Array.from({ length: columns * rows }, (_, particle) => particle), 0.3, radius);
    const domain: IAutoMovieSoftBodyDomain = {
      ...base,
      skin: backStop ? skin : { ...skin, particles: skin.particles.map((particle) => ({ ...particle, backStop: null })) },
      colliders: arm
        ? [{ kind: "body-capsule", id: "arm", actor: "actor", capsule: { from: "leftUpperArm", to: "leftLowerArm", radius: armRadius } }]
        : [],
    };
    assert.ok(validateSoftBodyDomain({ domain }).success);
    const simulate = prepareSimulateAutoMovieWearableSoftBody({ domain, subjectIndex: 0, maxSubjects: 1 });
    let deepest: number = -Infinity;
    for (let step: number = 1; step <= steps; ++step) {
      const positions = simulate({ step, frames: frames.slice(0, step + 1) }).state.positions;
      // The rigid chest carries the sheet's up normal and every rest point; each sphere sits one radius below.
      const { worldRotation } = chest(step);
      const normal: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(worldRotation, { x: 0, y: 1, z: 0 });
      for (let particle: number = 0; particle < columns * rows; ++particle) {
        const surface: IAutoMovieVector3 = onChest(step, {
          x: base.rest[particle * 3]! - bind.x,
          y: base.rest[particle * 3 + 1]! - bind.y,
          z: base.rest[particle * 3 + 2]! - bind.z,
        });
        const centre: number[] = [surface.x - normal.x * radius, surface.y - normal.y * radius, surface.z - normal.z * radius];
        deepest = Math.max(deepest, radius - softBodyParticleDistance([...positions.slice(particle * 3, particle * 3 + 3), ...centre], 0, 1));
      }
    }
    return deepest;
  };
  assert.ok(depth(false, false) > 0.01, "without a back stop the sheet sinks into the body");
  assert.ok(depth(true, false) <= 1e-12, "the back stop keeps it out at every step");
  assert.ok(depth(true, true) <= 1e-12, "and holds under the arm capsule's push");
});
