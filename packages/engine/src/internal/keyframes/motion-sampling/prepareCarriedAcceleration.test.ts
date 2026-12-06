import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { carriedAccelerationPeak } from "./carriedAccelerationPeak";
import { prepareCarriedAcceleration } from "./prepareCarriedAcceleration";

describe("prepareCarriedAcceleration", () => {
  test("is D^2 u^2 (1 - u)^3 / 2, peaking at u = 2/5", () => {
    const carry = prepareCarriedAcceleration(5);
    // u = 2/5: 25 * (4/25) * (27/125) / 2 = 54/125, D^2 times the peak 54/3125.
    assert.ok(Math.abs(carry(2) - 54 / 125) <= 1e-15);
    assert.ok(Math.abs(carry(2) - 25 * carriedAccelerationPeak()) <= 1e-15);
    for (const t of [-1, 0, 5, 6]) assert.equal(carry(t), 0, `at ${t}`);
  });

  test("starts at unit acceleration and keeps it over an endless carry", () => {
    const h: number = 1e-5;
    assert.ok(Math.abs((2 * prepareCarriedAcceleration(5)(h)) / (h * h) - 1) <= 1e-5);
    assert.equal(prepareCarriedAcceleration(Infinity)(3), 4.5);
  });

  test("refuses a read of a carry with no duration", () => {
    assert.throws(() => prepareCarriedAcceleration(-1)(1), {
      message: "A carried acceleration needs a positive duration",
    });
  });
});
