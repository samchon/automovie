import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nearestRest } from "./nearestRest";

test("picks the travel nearest zero and prefers the positive side on a tie", () => {
  assert.equal(nearestRest([3, -2, 5]), -2);
  assert.equal(nearestRest([-1, 1]), 1);
  assert.equal(nearestRest([1, -1]), 1);
  assert.equal(nearestRest([]), null);
});
