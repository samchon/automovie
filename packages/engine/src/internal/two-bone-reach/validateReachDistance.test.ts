import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validateReachDistance } from "./validateReachDistance";

describe("validateReachDistance", (): void => {
  test("admits zero and positive distances", (): void => {
    assert.doesNotThrow((): void => validateReachDistance(0));
    assert.doesNotThrow((): void => validateReachDistance(1.2));
  });

  test("refuses a negative distance with its value", (): void => {
    assert.throws((): void => validateReachDistance(-0.5), /non-negative, but was -0.5/);
  });
});
