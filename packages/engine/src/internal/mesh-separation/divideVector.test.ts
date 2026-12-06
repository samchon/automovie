import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { divideVector } from "./divideVector";

describe("divideVector", () => {
  test("divides each component by the scale", () => {
    assert.deepEqual(divideVector({ x: 3, y: -6, z: 9 }, 3), { x: 1, y: -2, z: 3 });
  });

  test("divides by a subnormal scale without forming its overflowing reciprocal", () => {
    const scale: number = 2 ** -1070;
    // 1 / scale overflows to Infinity, but each quotient stays finite.
    assert.equal(1 / scale, Infinity);
    assert.deepEqual(divideVector({ x: scale, y: -scale / 2, z: 0 }, scale), { x: 1, y: -0.5, z: 0 });
  });
});
