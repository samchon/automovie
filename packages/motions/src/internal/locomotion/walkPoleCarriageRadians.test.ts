import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { walkPoleCarriageDegrees } from "./walkPoleCarriageDegrees";
import { walkPoleCarriageRadians } from "./walkPoleCarriageRadians";

describe("walkPoleCarriageRadians", () => {
  test("reads 90 degrees as a quarter-turn", () => {
    assert.ok(Math.abs(walkPoleCarriageRadians(90) - Math.PI / 2) <= 1e-15);
  });

  test("inverts the conversion to degrees", () => {
    for (const radians of [-Math.PI, 0, 0.25, 6])
      assert.ok(Math.abs(walkPoleCarriageRadians(walkPoleCarriageDegrees(radians)) - radians) <= 1e-15);
  });
});
