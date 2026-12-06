import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { unsignedMiss } from "./unsignedMiss";

describe("unsignedMiss", () => {
  test("is 0 for the same rotation on either cover and grows as they part", () => {
    const raw = { x: 0, y: 0, z: 0, w: 1 };
    assert.equal(unsignedMiss(0, 0, 0, 1, raw, { x: 0, y: 0, z: 0, w: 1 }), 0);
    assert.equal(unsignedMiss(0, 0, 0, 1, raw, { x: 0, y: 0, z: 0, w: -1 }), 0);
    // A quarter turn apart: |cos 45| = sqrt(1/2).
    assert.ok(Math.abs(unsignedMiss(0, 0, 0, 1, raw, { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 }) - (1 - Math.SQRT1_2)) <= 1e-15);
  });
});
