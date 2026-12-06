import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { planWalkApproachTurnBetween } from "./planWalkApproachTurnBetween";

test("reads the turn from one heading to another", () => {
  assert.equal(planWalkApproachTurnBetween(10, 40), 30);
  assert.equal(planWalkApproachTurnBetween(40, 10), -30);
});

test("reads a heading crossing ±180 as the short turn", () => {
  assert.equal(planWalkApproachTurnBetween(170, -170), 20);
  assert.equal(planWalkApproachTurnBetween(-170, 170), -20);
  // A half turn either way reads -180.
  assert.equal(planWalkApproachTurnBetween(0, 180), -180);
});
