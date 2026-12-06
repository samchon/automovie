import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { swingPhysicalStanceSwingBound } from "./swingPhysicalStanceSwingBound";

describe("swingPhysicalStanceSwingBound", () => {
  test("divides the torque by the effective mass and the lever", () => {
    assert.equal(swingPhysicalStanceSwingBound({ torque: 12, effective: 3, length: 2 }), 2);
  });
});
