import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { carriedRatePeak } from "./carriedRatePeak";
import { prepareCarriedRate } from "./prepareCarriedRate";

describe("carriedRatePeak", () => {
  test("bounds the carried rate of a unit carry and is reached at one third", () => {
    const peak: number = carriedRatePeak();
    const rate = prepareCarriedRate(1);
    // u (1 - u)^3 (1 + 3 u) at u = 1/3.
    assert.ok(nclose(rate(1 / 3), (1 / 3) * (8 / 27) * 2, 1e-15));
    assert.ok(nclose(rate(1 / 3), peak, 1e-15));
    for (let i = 0; i <= 1000; ++i) assert.ok(rate(i / 1000) <= peak + 1e-15, `${i}`);
  });

  test("scales with the duration", () => {
    assert.ok(nclose(prepareCarriedRate(3)(1) / 3, carriedRatePeak(), 1e-15));
  });
});
