import type {
  IAutoMovieEntity,
  IAutoMovieIndexedSoftCloth,
  IAutoMovieMotionMovementRigid,
  IAutoMovieMotionOccurrence,
  IAutoMovieMotionRigidCloth,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareCapsuleExchange } from "./prepareCapsuleExchange";

const zero = { x: 0, y: 0, z: 0 };
const rotation = { ...zero, w: 1 };
const occurrence: IAutoMovieMotionOccurrence = { root: "panel", path: ["hit"], iterations: [2] };
const entity: IAutoMovieEntity = {
  id: "tip", profile: null, sites: [], slots: [], effectors: [],
  rig: { id: "tip", bones: [{ bone: "root", parent: null, joint: { type: "fixed" },
    rest: { translation: zero, rotation, scale: { x: 1, y: 1, z: 1 } } }] },
  bodies: [{ link: "root", body: { mass: 2, centerOfMass: null }, parts: [],
    shapes: [{ id: "tip", kind: "capsule", radius: 0.25, halfLength: 0.5,
      material: "smooth", transform: { position: zero, rotation } }] }],
};
const domain: IAutoMovieIndexedSoftCloth = {
  id: "patch", type: "indexed-cloth", version: 1, units: "meter",
  rest: [0, 0, 0, 1, 0, 0, 1, 0, 1], indices: [0, 1, 2], mass: [2, 1, 1],
  solver: { fixedStepDuration: 0.25, gravity: zero, drag: 0, iterations: 4,
    stretchCompliance: 1 / 64, referenceSpeed: 1, maxSteps: 3 },
  anchors: [], states: [], colliders: [], wind: null, selfCollision: false,
};
const cloth: IAutoMovieMotionRigidCloth = {
  start: 1, domain, pins: [{ particle: 1 }, { particle: 2, target: { type: "world",
    transform: { position: { x: 1, y: 0, z: 1 }, rotation } } }],
};
const movement: IAutoMovieMotionMovementRigid = {
  type: "rigid", cloth, bodies: [{ shape: { type: "entity" },
    from: { position: { ...zero, x: -0.5 }, rotation }, velocity: { ...zero, x: 0.75 } }],
};

test("a pinned triangle pushes back on the next step and holds both histories across seeks", () => {
  const result = prepareCapsuleExchange(occurrence, movement, entity);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const { cloth: sample, bodies: [body] } = result.value;
  assert.ok(sample && body);
  assert.ok(sample(1.75).positions[0]! > 0);
  assert.ok(body.pose(1.75).root.position.x < 0.0625);
  assert.equal(sample(0).step, 0);
  assert.equal(sample(1.5 - Number.EPSILON).step, 1);
  assert.equal(sample(1.5).step, 2);
  assert.equal(body.pose(1.5).root.position.x, -0.125);
  assert.equal(sample(2).step, 3);
  assert.equal(sample(2).positions, sample(1.75).positions);
  assert.deepEqual(sample(2).positions.slice(3), [1, 0, 0, 1, 0, 1]);
});

test("duplicate pins, initial overlap, crossing a pin and excessive duration refuse the exchange", () => {
  const cases: IAutoMovieMotionMovementRigid[] = [
    { ...movement, cloth: { ...cloth, pins: [{ particle: 1 }, { particle: 1 }] } },
    { ...movement, bodies: [{ ...movement.bodies[0]!, from: { position: zero, rotation } }] },
    { ...movement, cloth: { ...cloth, pins: [{ particle: 0 }] } },
    { ...movement, end: 2 },
  ];
  for (const source of cases) {
    const result = prepareCapsuleExchange(occurrence, source, entity);
    assert.ok(!result.success);
    assert.deepEqual(result.errors[0]!.iterations, [2]);
    assert.equal(result.value, null);
  }
});

test("a driven capsule has no independent mass to receive the reaction", () => {
  const { link, parts, shapes } = entity.bodies[0]!;
  const result = prepareCapsuleExchange(occurrence, movement, {
    ...entity, bodies: [{ link, parts, shapes, body: null }],
  });
  assert.ok(!result.success && result.value === null);
});
