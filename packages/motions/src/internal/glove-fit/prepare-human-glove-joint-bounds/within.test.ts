import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { within } from "./within";

describe("within", () => {
  test("admits a sweep that stays inside the range, bounds included", () => {
    assert.equal(within(0.5, 0.25, { min: 0.25, max: 0.75 }), true);
    assert.equal(within(0, 0, { min: 0, max: 0 }), true);
  });

  test("refuses a sweep past either bound", () => {
    assert.equal(within(0.3, 0.1, { min: 0.25, max: 1 }), false);
    assert.equal(within(0.9, 0.2, { min: 0, max: 1 }), false);
  });
});
