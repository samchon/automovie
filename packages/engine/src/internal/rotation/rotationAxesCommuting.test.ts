import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { rotationAxesCommuting } from "./rotationAxesCommuting";

describe("rotationAxesCommuting", () => {
  test("accepts exactly parallel axes", () => {
    assert.equal(rotationAxesCommuting({ x: 1, y: 2, z: 3 }, { x: -2, y: -4, z: -6 }), true);
  });

  test("accepts a zero axis", () => {
    assert.equal(rotationAxesCommuting({ x: 0, y: 0, z: 0 }, { x: 1, y: 2, z: 3 }), true);
  });

  test("rejects perpendicular axes", () => {
    assert.equal(rotationAxesCommuting({ x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }), false);
  });

  test("rejects axes whose rounded cross product vanishes", () => {
    // (1 + 2^-52)(1 - 2^-53) - 1 = 2^-53 - 2^-105 is nonzero, though the
    // product rounds to one in binary64.
    assert.equal(
      rotationAxesCommuting({ x: 0, y: 1 + 2 ** -52, z: 1 }, { x: 0, y: 1, z: 1 - 2 ** -53 }),
      false,
    );
  });

  test("rejects axes whose cross product overflows", () => {
    assert.equal(rotationAxesCommuting({ x: 0, y: 1e300, z: 0 }, { x: 0, y: 0, z: 1e300 }), false);
  });
});
