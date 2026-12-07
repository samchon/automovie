import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { prepareRotorcraftUnitAxis } from "./prepareRotorcraftUnitAxis";

describe("prepareRotorcraftUnitAxis", (): void => {
  test("normalizes an affine vector with orthogonal first derivative and exact subspan rate bounds", (): void => {
    // origin = (0, 2, 0), slope = (1, 0, 0): closest approach to origin is at t = 0 with radius = 2, area = 2.
    const axis = prepareRotorcraftUnitAxis({ x: 0, y: 2, z: 0 }, { x: 1, y: 0, z: 0 });

    // At t = 0: raw = (0, 2, 0), value = (0, 1, 0), rate = (0.5, 0, 0), acceleration = (0, -0.25, 0).
    const at0 = axis.at(0);
    assert.deepEqual(at0.value, { x: 0, y: 1, z: 0 });
    assert.deepEqual(at0.rate, { x: 0.5, y: 0, z: 0 });
    assert.ok(at0.acceleration.x === 0 && at0.acceleration.y === -0.25 && at0.acceleration.z === 0);

    // At any t, value is unit length and rate is orthogonal to value.
    const at2 = axis.at(2);
    const len2: number = Math.hypot(at2.value.x, at2.value.y, at2.value.z);
    const dotVR: number =
      at2.value.x * at2.rate.x + at2.value.y * at2.rate.y + at2.value.z * at2.rate.z;
    assert.ok(Math.abs(len2 - 1) <= 1e-15);
    assert.ok(Math.abs(dotVR) <= 1e-15);

    // On [-1, 1], nearest t = 0 lies inside -> radius = 2, rate bound = 2 / 4 = 0.5 >= |at(t).rate|.
    const bounds = axis.bounds(-1, 1);
    assert.equal(bounds.rate, 0.5);
    assert.equal(bounds.acceleration, 0.5 * (0.5 + 1));
    assert.ok(Math.hypot(at2.rate.x, at2.rate.y, at2.rate.z) <= bounds.rate);
  });

  test("handles zero slope as a constant unit axis with zero rates and bounds", (): void => {
    const constant = prepareRotorcraftUnitAxis({ x: 0, y: 0, z: 4 }, { x: 0, y: 0, z: 0 });
    assert.deepEqual(constant.at(3).value, { x: 0, y: 0, z: 1 });
    assert.deepEqual(constant.at(3).rate, { x: 0, y: 0, z: 0 });
    assert.deepEqual(constant.bounds(0, 5), { rate: 0, acceleration: 0, jerk: 0 });
  });
});
