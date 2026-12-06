import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { lengthRefusal } from "./lengthRefusal";

describe("lengthRefusal", () => {
  test("refuses a bone by its axis and measured length", () => {
    assert.deepEqual(lengthRefusal("end", -0), {
      success: false,
      type: "length",
      axis: "end",
      value: -0,
      feasible: null,
      fix: "Give the bone a positive length.",
    });
  });
});
