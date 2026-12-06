import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { displacementRoundoff } from "./displacementRoundoff";

describe("displacementRoundoff", () => {
  test("covers the rounding of 0.1 + 0.2 against 0.3", () => {
    const from: number = 0.1 + 0.2;
    const delta: number = 0.3 - from;
    assert.ok(delta !== 0);
    assert.ok(Math.abs(delta) <= displacementRoundoff(from, 0.3, delta));
  });

  test("scales by powers of two, ignores signs and vanishes at the origin", () => {
    const bound: number = displacementRoundoff(1.5, -2.25, -3.75);
    assert.equal(displacementRoundoff(3, -4.5, -7.5), 2 * bound);
    assert.equal(displacementRoundoff(-1.5, 2.25, 3.75), bound);
    assert.equal(bound, 7.5 * Number.EPSILON);
    assert.equal(displacementRoundoff(0, 0, 0), 0);
  });
});
