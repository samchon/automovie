import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { splitBernsteinScalar } from "./splitBernsteinScalar";

describe("splitBernsteinScalar", () => {
  test("splits t^2 at one half into (t/2)^2 and ((1 + t)/2)^2", () => {
    // (t/2)^2 = t^2/4: [0, 0, 1/4]; ((1 + t)/2)^2: [1/4, 1/2, 1].
    assert.deepEqual(splitBernsteinScalar([0, 0, 1], 0.5), [
      [0, 0, 0.25],
      [0.25, 0.5, 1],
    ]);
  });
});
