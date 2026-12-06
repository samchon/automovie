import type { IAutoMovieMotionInterval } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { invalidContinuousContactTime } from "./invalidContinuousContactTime";

describe("invalidContinuousContactTime", () => {
  test("refuses a time out of order with its value", () => {
    assert.deepEqual(invalidContinuousContactTime(-1), {
      success: false,
      type: "times",
      axis: "time",
      value: -1,
      feasible: null,
      fix: "Supply seconds in ascending order.",
    });
  });

  test("keeps an interval value as given", () => {
    const interval = { start: 2, end: 1 } as IAutoMovieMotionInterval;
    assert.equal(invalidContinuousContactTime(interval).value, interval);
  });
});
