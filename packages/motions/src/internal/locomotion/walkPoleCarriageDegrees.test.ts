import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { walkPoleCarriageDegrees } from "./walkPoleCarriageDegrees";
import { walkPoleCarriageRadians } from "./walkPoleCarriageRadians";

describe("walkPoleCarriageDegrees", () => {
  test("reads a half-turn as 180 degrees", () => {
    assert.ok(Math.abs(walkPoleCarriageDegrees(Math.PI) - 180) <= 1e-12);
  });

  test("inverts the conversion to radians", () => {
    for (const degrees of [-90, 0, 17.5, 359])
      assert.ok(Math.abs(walkPoleCarriageDegrees(walkPoleCarriageRadians(degrees)) - degrees) <= 1e-12);
  });
});
