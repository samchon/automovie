import { makeMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { FractionVector } from "./FractionVector";
import { support } from "./support";

const vector = (x: bigint, y: bigint, z: bigint, d: bigint = 1n): FractionVector => [
  makeMotionKeyFraction(x, d),
  makeMotionKeyFraction(y, d),
  makeMotionKeyFraction(z, d),
];

describe("support", () => {
  test("offsets the centre along the normal by the radius, rounded once", () => {
    // (1, 2, 3) + (0, 1/2, -1/2) * 3/2.
    assert.deepEqual(support(vector(1n, 2n, 3n), vector(0n, 1n, -1n, 2n), makeMotionKeyFraction(3n, 2n)), {
      x: 1,
      y: 2.75,
      z: 2.25,
    });
  });

  test("rounds an exact third to the nearest double", () => {
    assert.deepEqual(support(vector(0n, 0n, 0n), vector(1n, 0n, 0n), makeMotionKeyFraction(1n, 3n)), {
      x: 1 / 3,
      y: 0,
      z: 0,
    });
  });
});
