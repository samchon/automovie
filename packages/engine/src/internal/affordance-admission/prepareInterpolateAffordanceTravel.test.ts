import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareInterpolateAffordanceTravel } from "./prepareInterpolateAffordanceTravel";

describe("prepareInterpolateAffordanceTravel", (): void => {
  test("interpolates and extrapolates linearly", (): void => {
    const read = prepareInterpolateAffordanceTravel(1, 3, 10, 20);
    assert.equal(read(1), 10);
    assert.equal(read(2), 15);
    assert.equal(read(3), 20);
    assert.equal(read(5), 30);
  });

  test("stays finite when the input width overflows binary64", (): void => {
    const read = prepareInterpolateAffordanceTravel(-Number.MAX_VALUE, Number.MAX_VALUE, 0, 2);
    assert.equal(read(0), 1);
  });

  test("stays finite when the output span overflows binary64", (): void => {
    const read = prepareInterpolateAffordanceTravel(0, 2, -Number.MAX_VALUE, Number.MAX_VALUE);
    assert.equal(read(1), 0);
  });

  test("keeps precision when span times distance is subnormal", (): void => {
    // span * distance = 2^-1201 underflows to zero, but the exact answer 2^-601 is normal.
    const read = prepareInterpolateAffordanceTravel(0, 2 ** -600, 0, 2 ** -600);
    assert.equal(read(2 ** -601), 2 ** -601);
  });
});
