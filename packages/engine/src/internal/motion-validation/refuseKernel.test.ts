import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { refuseKernel } from "./refuseKernel";

describe("refuseKernel", (): void => {
  test("without a feasible range the refusal carries a null range", (): void => {
    assert.deepEqual(refuseKernel("unreachable", "goal", 2.5, "move the goal closer"), {
      success: false,
      type: "unreachable",
      axis: "goal",
      value: 2.5,
      feasible: null,
      fix: "move the goal closer",
    });
  });

  test("an absent bound of the feasible range is open (null)", (): void => {
    assert.deepEqual(
      refuseKernel("short", "duration", 0.1, "lengthen it", { minimum: 0.5, unit: "s" }).feasible,
      { type: "range", minimum: 0.5, maximum: null, unit: "s" },
    );
    assert.deepEqual(
      refuseKernel("fast", "speed", 9, "slow down", { maximum: 3, unit: "m/s" }).feasible,
      { type: "range", minimum: null, maximum: 3, unit: "m/s" },
    );
  });
});
