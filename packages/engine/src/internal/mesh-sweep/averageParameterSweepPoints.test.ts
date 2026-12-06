import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { averageParameterSweepPoints } from "./averageParameterSweepPoints";

describe("averageParameterSweepPoints", () => {
  test("writes the weighted mean, keeping an exactly cancelling zero", () => {
    const out: Float64Array = new Float64Array(2);
    averageParameterSweepPoints(
      Float64Array.from([1, 3]),
      Float64Array.from([2, -2]),
      Float64Array.from([1, 1]),
      out,
    );
    assert.deepEqual([...out], [2, 0]);
  });

  test("averages a subnormal constant to itself", () => {
    const out: Float64Array = new Float64Array(2);
    const tiny: number = Number.MIN_VALUE;
    averageParameterSweepPoints(
      Float64Array.from([tiny, tiny]),
      Float64Array.from([0, 0]),
      Float64Array.from([0.25, 0.75]),
      out,
    );
    assert.deepEqual([...out], [tiny, 0]);
  });

  test("refuses a nonpositive weight", () => {
    assert.throws(
      () =>
        averageParameterSweepPoints(
          Float64Array.from([1]),
          Float64Array.from([1]),
          Float64Array.from([0]),
          new Float64Array(2),
        ),
      /parameter sweep average input overflows/,
    );
  });

  test("refuses a nonzero mean that rounds to zero", () => {
    const tiny: number = Number.MIN_VALUE;
    // The mean is MIN_VALUE / 2, a tie that rounds to even zero.
    const out: Float64Array = Float64Array.from([7, 7]);
    assert.throws(
      () =>
        averageParameterSweepPoints(
          Float64Array.from([tiny, -tiny]),
          Float64Array.from([0, 0]),
          Float64Array.from([0.75, 0.25]),
          out,
        ),
      /parameter sweep average is not representable/,
    );
    assert.deepEqual([...out], [7, 7]);
  });
});
