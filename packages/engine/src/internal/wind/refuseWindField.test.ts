import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { refuseWindField } from "./refuseWindField";

describe("refuseWindField", () => {
  test("refuses one gust field with its value and fix", () => {
    assert.deepEqual(refuseWindField("gusts[0].period", -1, "Use a positive period."), {
      success: false,
      type: "gusts",
      axis: "gusts[0].period",
      value: -1,
      feasible: null,
      fix: "Use a positive period.",
    });
  });
});
