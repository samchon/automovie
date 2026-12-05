import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanArmJetApply } from "./humanArmJetApply";

describe("humanArmJetApply", () => {
  test("composes an outer function by the chain rule to second order", () => {
    // exp(t^2) at t = 3 from the inner jet [9, 6, 2] and exp's own derivatives.
    const e: number = Math.exp(9);
    const out = humanArmJetApply([9, 6, 2], e, e, e);
    assert.equal(out[0], e);
    // d/dt = 2t e^(t^2); d2/dt2 = (2 + 4 t^2) e^(t^2).
    assert.ok(Math.abs(out[1] - 6 * e) <= 1e-12 * e);
    assert.ok(Math.abs(out[2] - 38 * e) <= 1e-12 * e);
  });

  test("leaves a constant inner value constant", () => {
    assert.deepEqual(humanArmJetApply([4, 0, 0], 2, 0.25, -1 / 32), [2, 0, 0]);
  });
});
