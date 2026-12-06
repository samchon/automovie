import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { meanDecayLoss } from "./meanDecayLoss";

describe("meanDecayLoss", () => {
  const direct = (x: number): number => 1 - (1 - Math.exp(-x)) / x;

  test("matches 1 − (1 − e^−x)/x away from zero", () => {
    for (const x of [-3, -0.5, 0.2, 1, 40])
      assert.ok(nclose(meanDecayLoss(x), direct(x), 1e-15 * Math.max(1, Math.abs(direct(x)))), `${x}`);
  });

  test("follows the series x/2 − x²/6 + x³/24 − x⁴/120 near zero and meets the direct form at the switch", () => {
    for (const x of [1e-12, -1e-8, 1e-4]) {
      // The next term, x⁵/720, is below the tolerance at every x here.
      const series: number = x / 2 - (x * x) / 6 + (x * x * x) / 24 - (x * x * x * x) / 120;
      assert.ok(nclose(meanDecayLoss(x), series, Math.abs(x) * 1e-15), `${x}`);
    }
    assert.equal(meanDecayLoss(0), 0);
    for (const x of [0.125, -0.125])
      assert.ok(nclose(meanDecayLoss(x), direct(x), 1e-15), `${x}`);
  });
});
