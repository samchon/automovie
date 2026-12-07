import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { preparePhysicalTargetIntervalClock } from "./preparePhysicalTargetIntervalClock";

describe("preparePhysicalTargetIntervalClock", () => {
  test("rises linearly from start over duration and clamps outside", () => {
    const fraction = preparePhysicalTargetIntervalClock(1, 2);
    assert.equal(fraction(0), 0);
    assert.equal(fraction(1), 0);
    assert.equal(fraction(2), 0.5);
    assert.equal(fraction(3), 1);
    assert.equal(fraction(9), 1);
  });
});
