import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { carriedAccelerationPeak } from "./carriedAccelerationPeak";
import { prepareCarriedAcceleration } from "./prepareCarriedAcceleration";

describe("carriedAccelerationPeak", () => {
  test("bounds the carried acceleration of a unit carry and is reached at two fifths", () => {
    const peak: number = carriedAccelerationPeak();
    const factor = prepareCarriedAcceleration(1);
    // u^2 (1 - u)^3 / 2 at u = 2/5.
    assert.ok(nclose(factor(0.4), (0.16 * 0.216) / 2, 1e-15));
    assert.ok(nclose(factor(0.4), peak, 1e-15));
    for (let i = 0; i <= 1000; ++i) assert.ok(factor(i / 1000) <= peak + 1e-15, `${i}`);
  });

  test("scales with the squared duration", () => {
    assert.ok(nclose(prepareCarriedAcceleration(2)(0.8) / 4, carriedAccelerationPeak(), 1e-15));
  });
});
