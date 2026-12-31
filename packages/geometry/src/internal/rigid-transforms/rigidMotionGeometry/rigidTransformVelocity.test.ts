import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import { rigidTransformVelocity } from "./rigidTransformVelocity";

type Frame = Pick<IAutoMovieTransform, "translation" | "rotation">;
const zero = { x: 0, y: 0, z: 0 };
const identity: Frame = { translation: zero, rotation: { ...zero, w: 1 } };

describe("rigidTransformVelocity", () => {
  test("reports world angular velocity independent of quaternion sign and reverses endpoints", () => {
    const earlier = turned(0.35);
    const later = turned(0.55);
    const original = structuredClone([earlier, later]);
    const observed = rigidTransformVelocity(earlier, later, 0.2);
    vectorNear(observed.linear, { x: 0.4, y: -0.2, z: 0.1 });
    vectorNear(observed.angular, { x: -1.25, y: 0, z: 0 });
    for (const [first, second] of [[-1, 1], [1, -1], [-1, -1]] as const)
      vectorNear(rigidTransformVelocity(turned(0.35, first), turned(0.55, second), 0.2).angular, {
        x: -1.25, y: 0, z: 0,
      });
    const reversed = rigidTransformVelocity(later, earlier, 0.2);
    vectorNear(reversed.angular, { x: 1.25, y: 0, z: 0 });
    vectorNear(reversed.linear, { x: -0.4, y: 0.2, z: -0.1 });
    observed.linear.x = observed.angular.x = 100;
    assert.deepEqual([earlier, later], original);
  });

  test("matches constant angular speed and first-order one-sided point secants", () => {
    const time = 0.4;
    const expected = { x: 0.3 - 2 * Math.sin(2 * time), y: 0, z: -0.1 - 2 * Math.cos(2 * time) };
    const point = (t: number): Frame => ({
      translation: { x: 0.3 * t + Math.cos(2 * t), y: 0, z: -0.1 * t - Math.sin(2 * t) },
      rotation: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) },
    });
    const errors = [0.01, 0.005].map((step) => {
      const result = rigidTransformVelocity(point(time - step), point(time), step);
      vectorNear(result.angular, { x: 0, y: 2, z: 0 });
      return Math.hypot(result.linear.x - expected.x, result.linear.z - expected.z);
    });
    assert.ok(errors[0]! > 0.019);
    assert.ok(Math.abs(errors[1]! / errors[0]! - 0.5) <= 0.001);
  });

  test("admits subnormal steps and a rotation strictly shorter than a half turn", () => {
    const stationary = rigidTransformVelocity(identity, identity, Number.MIN_VALUE);
    vectorNear(stationary.linear, zero);
    vectorNear(stationary.angular, zero);
    const tiny = rigidTransformVelocity(identity, { ...identity, rotation: { x: 0, y: 1e-320, z: 0, w: 1 } }, 1e-320);
    assert.ok(Math.abs(tiny.angular.y - 2) <= 0.001);
    const half = rigidTransformVelocity(identity, { ...identity, rotation: { x: 1, y: 0, z: 0, w: 1e-12 } }, 1);
    assert.ok(Math.abs(half.angular.x - (Math.PI - 2e-12)) <= 1e-14);
  });

  test("refuses ambiguous, nonunit, invalid-duration and overflow inputs", () => {
    for (const seconds of [-1, 0])
      assert.throws(() => rigidTransformVelocity(identity, identity, seconds), /positive seconds/);
    for (const x of [-1, 1])
      assert.throws(() => rigidTransformVelocity(identity, { ...identity, rotation: { x, y: 0, z: 0, w: 0 } }, 1), /half-turn/);
    for (const w of [0, 2])
      assert.throws(() => rigidTransformVelocity(identity, { ...identity, rotation: { ...zero, w } }, 1));
    assert.throws(() => rigidTransformVelocity(turned(0.35), turned(0.55), Number.MIN_VALUE), /representable/);
    assert.throws(() => rigidTransformVelocity(
      { ...identity, translation: { x: -Number.MAX_VALUE, y: 0, z: 0 } },
      { ...identity, translation: { x: Number.MAX_VALUE, y: 0, z: 0 } },
      1,
    ), /representable/);
  });
});

function turned(time: number, sign: number = 1): Frame {
  // A fixed Z90 parent sends the local Y angular velocity along world -X.
  const sine = Math.sin(1.25 * time / 2) * Math.SQRT1_2 * sign;
  const cosine = Math.cos(1.25 * time / 2) * Math.SQRT1_2 * sign;
  return {
    translation: { x: 0.4 * time, y: -0.2 * time, z: 0.1 * time },
    rotation: { x: -sine, y: sine, z: cosine, w: cosine },
  };
}

function vectorNear(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  for (const axis of ["x", "y", "z"] as const)
    assert.ok(Math.abs(actual[axis] - expected[axis]) <= 1e-12, `Incorrect ${axis} component.`);
}
