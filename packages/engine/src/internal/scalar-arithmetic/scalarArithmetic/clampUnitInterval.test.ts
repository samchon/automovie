import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { clampUnitInterval } from "./clampUnitInterval";

describe("clampUnitInterval", () => {
  test("limits a value to [0, 1]", () => {
    assert.equal(clampUnitInterval(-0.5), 0);
    assert.equal(clampUnitInterval(0.25), 0.25);
    assert.equal(clampUnitInterval(2), 1);
  });
});
