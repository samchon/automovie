import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { orderedQuadrupedFootingInterval } from "./orderedQuadrupedFootingInterval";

describe("orderedQuadrupedFootingInterval", (): void => {
  test("admits an interval whose upper bound passes its lower", (): void => {
    assert.equal(orderedQuadrupedFootingInterval([-1, 2]), true);
  });

  test("refuses an empty or reversed interval", (): void => {
    assert.equal(orderedQuadrupedFootingInterval([1, 1]), false);
    assert.equal(orderedQuadrupedFootingInterval([2, -1]), false);
  });
});
