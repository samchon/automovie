import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareMotionSpeedReachingPhases } from "./prepareMotionSpeedReachingPhases";

describe("prepareMotionSpeedReachingPhases", (): void => {
  test("keeps every strictly increasing endpoint with its phase", (): void => {
    assert.deepEqual(prepareMotionSpeedReachingPhases([1, 3, 6]), { ends: [1, 3, 6], phases: [0, 1, 2] });
  });

  test("drops a hold that repeats an endpoint and a phase that ends earlier", (): void => {
    assert.deepEqual(prepareMotionSpeedReachingPhases([1, 1, 0.999, 4]), {
      ends: [1, 4],
      phases: [0, 3],
    });
  });
});
