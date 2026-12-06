import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { GAMMA } from "./GAMMA";
import { normalizedScore } from "./normalizedScore";

describe("normalizedScore", () => {
  test("reads the absolute dot product and bounds its rounding by the term magnitudes", () => {
    const score = normalizedScore(0.5, -0.5, 0.5, 0.5, { x: 0.5, y: 0.5, z: 0.5, w: 0.5 });
    // Terms 0.25, -0.25, 0.25, 0.25: value 0.5, magnitude 1.
    assert.equal(score.value, 0.5);
    assert.equal(score.error, GAMMA / (1 - GAMMA) + 4 * Number.MIN_VALUE);
  });

  test("keeps a positive error for an exact zero", () => {
    const score = normalizedScore(0, 0, 0, 0, { x: 0, y: 0, z: 0, w: 1 });
    assert.equal(score.value, 0);
    assert.ok(score.error > 0);
  });
});
