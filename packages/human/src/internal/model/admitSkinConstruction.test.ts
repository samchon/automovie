import assert from "node:assert/strict";
import { test } from "vitest";

import { admitSkinConstruction } from "./admitSkinConstruction";

test("both skin paths require a positive construction tolerance in metres", () => {
  for (const detail of ["draw", "contact"] as const) {
    assert.deepEqual(admitSkinConstruction({ accuracy: 0.0001, detail }), []);
    for (const accuracy of [0, -0.0001, NaN, Infinity, -Infinity]) {
      const errors = admitSkinConstruction({ accuracy, detail });
      assert.equal(errors.length, 1);
      assert.deepEqual(errors[0]!.segments, ["accuracy"]);
      assert.equal(errors[0]!.reason, "Invalid construction tolerance.");
    }
  }
});
