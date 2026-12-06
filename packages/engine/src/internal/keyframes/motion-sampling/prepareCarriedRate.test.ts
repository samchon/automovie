import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { carriedRatePeak } from "./carriedRatePeak";
import { prepareCarriedRate } from "./prepareCarriedRate";

describe("prepareCarriedRate", () => {
  test("is D u (1 - u)^3 (1 + 3u), peaking at u = 1/3", () => {
    const carry = prepareCarriedRate(3);
    // u = 1/3: 3 * (1/3) * (8/27) * 2 = 16/27, which is D times the peak 16/81.
    assert.ok(Math.abs(carry(1) - 16 / 27) <= 1e-15);
    assert.ok(Math.abs(carry(1) - 3 * carriedRatePeak()) <= 1e-15);
    // u = 1/2: 3 * (1/2) * (1/8) * (5/2) = 15/32.
    assert.ok(Math.abs(carry(1.5) - 15 / 32) <= 1e-15);
    for (const t of [-1, 0, 3, 4]) assert.equal(carry(t), 0, `at ${t}`);
  });

  test("starts at unit slope and keeps it over an endless carry", () => {
    const h: number = 1e-7;
    assert.ok(Math.abs(prepareCarriedRate(3)(h) / h - 1) <= 1e-6);
    assert.equal(prepareCarriedRate(Infinity)(2.5), 2.5);
  });

  test("refuses a read of a carry with no duration", () => {
    assert.throws(() => prepareCarriedRate(0)(1), {
      message: "A carried rate needs a positive duration",
    });
  });
});
