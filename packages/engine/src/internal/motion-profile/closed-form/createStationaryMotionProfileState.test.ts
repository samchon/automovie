import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { createStationaryMotionProfileState } from "./createStationaryMotionProfileState";

describe("createStationaryMotionProfileState", () => {
  test("holds the value at rest with no rate or acceleration", () => {
    assert.deepEqual(createStationaryMotionProfileState(-2.5), { value: -2.5, rate: 0, acceleration: 0 });
  });

  test("returns a fresh record on each call", () => {
    const a = createStationaryMotionProfileState(1);
    a.value = 9;
    assert.equal(createStationaryMotionProfileState(1).value, 1);
  });
});
