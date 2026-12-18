import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { preparePhysicalDisturbanceFollowCrossing } from "./preparePhysicalDisturbanceFollowCrossing";

describe("preparePhysicalDisturbanceFollowCrossing", () => {
  // With a resting plan, omega 1 and no feedback split, the pivot is the
  // capture point held + d e^(t - start).
  const crossing = preparePhysicalDisturbanceFollowCrossing(
    [
      { x: -0.5, y: -0.5 },
      { x: -0.5, y: 0.5 },
      { x: 0.5, y: 0.5 },
      { x: 0.5, y: -0.5 },
    ],
    1,
  )(() => ({ position: { x: 0, z: 0 }, velocity: { x: 0, z: 0 } }));

  test("finds the time the pivot enters the support", () => {
    // 2 - e^(t - 1) = 0.5 at t = 1 + ln 1.5.
    const at: number = crossing({ x: 2, z: 0 }, { x: -1, z: 0 }, [], 1, 2);
    assert.ok(Math.abs(at - (1 + Math.log(1.5))) <= 1e-14);
  });

  test("returns the end when the pivot stays outside", () => {
    assert.equal(crossing({ x: 2, z: 0 }, { x: 0, z: 0 }, [], 1, 2), 2);
  });

  test("returns the moment itself for a span without width", () => {
    assert.equal(crossing({ x: 0, z: 0 }, { x: 0, z: 0 }, [], 2, 2), 2);
    const next: number = 2 + 2 ** -51;
    assert.equal(crossing({ x: 0, z: 0 }, { x: 0, z: 0 }, [], 2, next), 2);
  });
});
