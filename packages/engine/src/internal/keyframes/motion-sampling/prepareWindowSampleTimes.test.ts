import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareWindowSampleTimes } from "./prepareWindowSampleTimes";

describe("prepareWindowSampleTimes", () => {
  test("samples the grid and keeps both ends", () => {
    assert.deepEqual(prepareWindowSampleTimes(0, 1, 4), [0, 0.25, 0.5, 0.75, 1]);
    assert.deepEqual(prepareWindowSampleTimes(0, 0.9, 4), [0, 0.25, 0.5, 0.75, 0.9]);
    assert.deepEqual(prepareWindowSampleTimes(2, 2, 4), [2]);
  });

  test("coalesces instants that round together", () => {
    // 2^53 + k/4 rounds to 2^53 for every k below 4.
    const start: number = 2 ** 53;
    assert.deepEqual(prepareWindowSampleTimes(start, start + 2, 4), [start, start + 2]);
  });

  test("refuses a reversed window and a rate that is not positive", () => {
    for (const [start, end, rate] of [
      [1, 0, 4],
      [0, 1, 0],
    ] as const)
      assert.throws(() => prepareWindowSampleTimes(start, end, rate), RangeError);
  });
});
