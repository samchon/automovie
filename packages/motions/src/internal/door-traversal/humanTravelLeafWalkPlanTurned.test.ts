import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { humanTravelLeafWalkPlanTurned } from "./humanTravelLeafWalkPlanTurned";

test("turns from one heading to another the short way round", () => {
  assert.equal(humanTravelLeafWalkPlanTurned(10, 80), 70);
  assert.equal(humanTravelLeafWalkPlanTurned(80, 10), -70);
  assert.equal(humanTravelLeafWalkPlanTurned(170, -170), 20);
  assert.equal(humanTravelLeafWalkPlanTurned(-170, 170), -20);
  assert.equal(humanTravelLeafWalkPlanTurned(0, 725), 5);
});

test("reads a half turn as -180", () => {
  assert.equal(humanTravelLeafWalkPlanTurned(0, 180), -180);
  assert.equal(humanTravelLeafWalkPlanTurned(90, -90), -180);
});
