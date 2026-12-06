import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { upperFloat64 } from "./upperFloat64";

describe("upperFloat64", () => {
  test("returns the very next double above a nonzero bound", () => {
    for (const value of [1, 0.1, Math.PI / 180, 1e-300, 12345.678, -2.5]) {
      const up: number = upperFloat64(value);
      assert.ok(up > value, `${value}`);
      // No double lies strictly between: the midpoint rounds to one of them.
      const mid: number = value + (up - value) / 2;
      assert.ok(mid === value || mid === up, `${value}`);
    }
    // One unit in the last place above 1 is the machine epsilon.
    assert.equal(upperFloat64(1), 1 + Number.EPSILON);
  });

  test("keeps zero exact", () => {
    assert.equal(upperFloat64(0), 0);
  });
});
