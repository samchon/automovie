import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareWalkLegBehind } from "./prepareWalkLegBehind";

/** Rounding of an inverse cosine, radians. */
const ROUNDING: number = 1e-12;

describe("prepareWalkLegBehind", () => {
  // The law of cosines on a 0.4 m thigh, a 0.4 m shank and the reach.
  const behind: (reach: number) => number = prepareWalkLegBehind({
    measure: { thigh: 0.4, shank: 0.4 },
  });

  test("reads the thigh-to-reach angle of an equilateral leg as 60 degrees", () => {
    assert.ok(Math.abs(behind(0.4) - Math.PI / 3) <= ROUNDING);
  });

  test("reads a reach at or past the straight leg as straight", () => {
    assert.equal(behind(0.8), 0);
    assert.equal(behind(1), 0);
  });

  test("holds the denominator off zero for a hip on its ankle", () => {
    // Equal segments make the numerator 0.16 + 0 - 0.16 = 0: a right angle.
    assert.equal(behind(0), Math.PI / 2);
    // A thigh longer than its shank makes it (0.2025 - 0.16) over
    // 0.9 * COINCIDENT, far past 1, which the clamp reads folded.
    const longer: (reach: number) => number = prepareWalkLegBehind({
      measure: { thigh: 0.45, shank: 0.4 },
    });
    assert.equal(longer(0), 0);
  });
});
