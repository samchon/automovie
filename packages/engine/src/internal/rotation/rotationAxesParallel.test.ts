import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { rotationAxesParallel } from "./rotationAxesParallel";

describe("rotationAxesParallel", () => {
  test("accepts a scaled copy of the same axis", () => {
    // (1, 2, 3) x (2, 4, 6) has every component exactly zero.
    assert.equal(rotationAxesParallel({ x: 1, y: 2, z: 3 }, { x: 2, y: 4, z: 6 }), true);
  });

  test("accepts an opposite axis", () => {
    assert.equal(rotationAxesParallel({ x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: -5 }), true);
  });

  test("accepts a zero axis", () => {
    assert.equal(rotationAxesParallel({ x: 0, y: 0, z: 0 }, { x: 7, y: -1, z: 2 }), true);
  });

  test("rejects perpendicular axes", () => {
    // +X x +Y is +Z.
    assert.equal(rotationAxesParallel({ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }), false);
  });
});
