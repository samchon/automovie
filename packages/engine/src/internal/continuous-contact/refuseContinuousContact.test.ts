import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { refuseContinuousContact } from "./refuseContinuousContact";

describe("refuseContinuousContact", () => {
  test("refuses one field with no feasible value", () => {
    assert.deepEqual(refuseContinuousContact("times", "times[2]", -1, "Use sorted times."), {
      success: false,
      type: "times",
      axis: "times[2]",
      value: -1,
      feasible: null,
      fix: "Use sorted times.",
    });
  });
});
