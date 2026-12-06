import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { precision } from "./precision";

describe("precision", () => {
  test("refuses the named axis with no feasible range", () => {
    assert.deepEqual(precision("keys[2].time", 1e-200, "Use wider keys."), {
      success: false,
      type: "precision",
      axis: "keys[2].time",
      value: 1e-200,
      feasible: null,
      fix: "Use wider keys.",
    });
  });
});
