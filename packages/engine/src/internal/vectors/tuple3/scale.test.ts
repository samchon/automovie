import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { scale } from "./scale";

describe("scale", () => {
  test("multiplies each component by the scalar", () => {
    assert.deepStrictEqual(scale([1, -2, 3], 2), [2, -4, 6]);
  });

  test("keeps the sign of zero under a negative scale", () => {
    const r = scale([0, 1, 0], -1);
    assert.ok(Object.is(r[0], -0));
    assert.strictEqual(r[1], -1);
  });
});
