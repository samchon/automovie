import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanArmPathCallLimit } from "./prepareHumanArmPathCallLimit";

/*
 * OMPL's `IterationTerminationCondition` answers no to its first `maxCalls_`
 * asks and yes to every later one.
 */
describe("prepareHumanArmPathCallLimit", () => {
  test("lets the planner run for exactly as many asks as its limit", () => {
    const stop = prepareHumanArmPathCallLimit(3);
    assert.deepEqual([1, 2, 3, 4, 5].map(stop), [false, false, false, true, true]);
  });

  test("stops at the first ask with a limit of none", () => {
    assert.equal(prepareHumanArmPathCallLimit(0)(1), true);
  });
});
