import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanSideSign } from "./humanSideSign";

test("points +x to the performer's left and -x to the right, mirror images of each other", () => {
  assert.equal(humanSideSign("left"), 1);
  assert.equal(humanSideSign("right"), -1);
  assert.equal(humanSideSign("left") + humanSideSign("right"), 0);
});
