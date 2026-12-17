import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IArm } from "./IArm";
import { pole } from "./pole";

describe("pole", () => {
  const arm: IArm = { shoulder: { x: 0.2, y: 1.4, z: 0 }, upper: 0.3, lower: 0.25, outward: { x: 1, y: 0, z: 0 }, palm: undefined as never, radius: 0.04, forearm: 0.035 };

  test("hangs the elbow straight below the shoulder with no forward hang", () => {
    assert.deepEqual(pole(arm, 0), { x: 0.2, y: 1.4 - 0.3, z: 0 });
  });

  test("keeps the upper arm's length as it hangs forward", () => {
    // A 3-4-5 triangle: 0.18 m forward leaves 0.24 m below a 0.3 m upper arm.
    const elbow = pole(arm, 0.18);
    assert.ok(Math.abs(elbow.y - (1.4 - 0.24)) < 1e-12 && elbow.z === 0.18 && elbow.x === 0.2);
  });

  test("levels the elbow at the shoulder's height when the hang exceeds the upper arm", () => {
    assert.equal(pole(arm, 0.5).y, 1.4);
  });
});
