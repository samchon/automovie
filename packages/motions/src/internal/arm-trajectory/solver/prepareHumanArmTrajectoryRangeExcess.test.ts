import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanArmTrajectoryRangeExcess } from "./prepareHumanArmTrajectoryRangeExcess";

test("reads the largest hard-limit excess, including the swing disc", () => {
  const read = prepareHumanArmTrajectoryRangeExcess(
    { free: [[2, 3]], bounds: [[null, null, [-1, 4], null]] },
    0,
    5,
  );
  // A 0.01-degree range excess is one unit of the solver's tolerance.
  assert.equal(read([0, 3, 0, 999]), -100);
  assert.equal(read([4, 3, 4, 999]), 0);
  assert.equal(read([0, 3, 4.5, 999]), 50);
  assert.equal(read([0, 6, 4.5, 999]), 100);
});
