import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { HINGED_SWIVEL_SWEEP_STEP } from "./HINGED_SWIVEL_SWEEP_STEP";
import { hingedSwivelReach } from "./hingedSwivelReach";

describe("hingedSwivelReach", () => {
  test("is one sweep step without a step count and that many steps with one", () => {
    assert.equal(hingedSwivelReach({}), HINGED_SWIVEL_SWEEP_STEP);
    assert.equal(hingedSwivelReach({ steps: 12 }), 12 * HINGED_SWIVEL_SWEEP_STEP);
  });
});
