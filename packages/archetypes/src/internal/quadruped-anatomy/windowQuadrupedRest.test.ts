import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { windowQuadrupedRest } from "./windowQuadrupedRest";

describe("windowQuadrupedRest", (): void => {
  test("copies an admitted window, including the whole clock", (): void => {
    for (const [startShare, endShare] of [
      [0, 1],
      [0.25, 0.5],
      [0.999, 1],
    ] as const) {
      const value = { startShare, endShare };
      const copy = windowQuadrupedRest(value);
      assert.deepEqual(copy, value);
      assert.notEqual(copy, value);
    }
  });

  test("refuses an empty, reversed or out-of-clock window", (): void => {
    for (const [startShare, endShare] of [
      [0.5, 0.5],
      [0.6, 0.4],
      [-0.1, 0.5],
      [0.5, 1.1],
    ] as const)
      assert.throws(
        (): unknown => windowQuadrupedRest({ startShare, endShare }),
        RangeError,
      );
  });
});
