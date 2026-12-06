import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { slabTravel } from "./slabTravel";

describe("slabTravel", () => {
  test("multiplies the offset to the bound by the reciprocal direction", () => {
    assert.equal(slabTravel(3, 1, 0.5, 2), 1);
    assert.equal(slabTravel(-1, 1, -0.25, -4), 0.5);
    // A zero component with a nonzero offset travels infinitely far.
    assert.equal(slabTravel(2, 1, Infinity, 0), Infinity);
  });

  test("divides directly when a subnormal component overflows its reciprocal", () => {
    const tiny: number = 2 ** -1074;
    assert.equal(slabTravel(tiny, 0, 1 / tiny, tiny), 1);
  });

  test("refuses the indeterminate travel of a zero component on its own slab", () => {
    assert.throws(() => slabTravel(1, 1, Infinity, 0), /indeterminate/);
  });
});
