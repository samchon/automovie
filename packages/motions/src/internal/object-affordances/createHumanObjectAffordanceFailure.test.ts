import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createHumanObjectAffordanceFailure } from "./createHumanObjectAffordanceFailure";

describe("createHumanObjectAffordanceFailure", () => {
  test("marks the facts as a failed affordance measure", () => {
    assert.deepEqual(
      createHumanObjectAffordanceFailure({
        axis: "site",
        value: "handle",
        feasible: null,
        reason: "the door has no handle site",
        fix: "declare the handle",
      }),
      {
        success: false,
        kind: "affordance",
        axis: "site",
        value: "handle",
        feasible: null,
        reason: "the door has no handle site",
        fix: "declare the handle",
      },
    );
  });
});
