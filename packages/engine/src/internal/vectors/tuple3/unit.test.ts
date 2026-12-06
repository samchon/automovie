import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { unit } from "./unit";

describe("unit", () => {
  test("divides by the length", () => {
    assert.deepStrictEqual(unit([0, 3, 4]), [0, 0.6, 0.8]);
  });

  test("refuses the zero vector with null", () => {
    assert.strictEqual(unit([0, 0, 0]), null);
  });
});
