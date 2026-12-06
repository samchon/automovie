import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareAdvance } from "./prepareAdvance";
import { scalar } from "./scalar";

describe("prepareAdvance", () => {
  test("stays on the particular solution (a + bτ)/ω² − 2ζb/ω³ of a drive line", () => {
    const omega: number = 5;
    const zeta: number = 0.4;
    const start: number = 10;
    const slope: number = 3;
    const offset: number = start / omega ** 2 - (2 * zeta * slope) / omega ** 3;
    const advance = prepareAdvance(omega, zeta)(scalar(offset, slope / omega ** 2), { start, slope });
    for (const t of [0.5, 2]) {
      assert.ok(nclose(advance(t).value.x, offset + (slope * t) / omega ** 2, 1e-14), `${t}`);
      assert.ok(nclose(advance(t).rate.x, slope / omega ** 2, 1e-14), `${t}`);
      assert.equal(advance(t).value.y, 0);
    }
  });

  test("decays from a displaced rest with no drive", () => {
    const advance = prepareAdvance(2, 1)(scalar(1, 0), { start: 0, slope: 0 });
    // Critical damping: (1 + ωt) e^−ωt
    assert.ok(nclose(advance(0.5).value.x, 2 * Math.exp(-1), 1e-15));
  });
});
