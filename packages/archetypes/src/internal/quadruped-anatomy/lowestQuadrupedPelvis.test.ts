import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IQuadrupedPelvisHip } from "./IQuadrupedPelvisHip";
import { lowestQuadrupedPelvis } from "./lowestQuadrupedPelvis";

/** A hip one metre below the lumbosacral joint, its goal below and ahead. */
function hip(goal: { x: number; y: number; z: number }, maximum: number): IQuadrupedPelvisHip {
  return {
    joint: { pivot: { x: 0.1, y: 1, z: 0 }, glenoid: { x: 0.1, y: 0, z: 0 } },
    goal,
    reach: { minimum: 0, maximum },
  };
}

describe("lowestQuadrupedPelvis", (): void => {
  test("is a single hip's highest root translation at rest", (): void => {
    // (−2 − h)² + 1.5² = 2.5² at the bound, so h = −2 + 2.
    assert.equal(lowestQuadrupedPelvis([hip({ x: 0.1, y: -2, z: 1.5 }, 2.5)], 0, 0, false), 0);
    // A 0.5 m margin shortens a 3 m reach to the same 2.5 m.
    assert.equal(lowestQuadrupedPelvis([hip({ x: 0.1, y: -2, z: 1.5 }, 3)], 0, 0.5, false), 0);
  });

  test("takes the lowest of the hips' bounds", (): void => {
    const hips = [hip({ x: 0.1, y: -2, z: 1.5 }, 2.5), hip({ x: 0.1, y: -2.5, z: 0 }, 2)];
    assert.equal(lowestQuadrupedPelvis(hips, 0, 0, false), -0.5);
  });

  test("counts an unreachable hip's excess when extended, else negative infinity", (): void => {
    const hips = [hip({ x: 0.1, y: -2, z: 3 }, 2)];
    assert.equal(lowestQuadrupedPelvis(hips, 0, 0, false), -Infinity);
    assert.equal(lowestQuadrupedPelvis(hips, 0, 0, true), -2 - 1);
  });

  test("reads each hip where the turn carries it", (): void => {
    // A quarter turn takes the hip from (0, 0) to (1, −1) in (y, z).
    const at: number = lowestQuadrupedPelvis([hip({ x: 0.1, y: -1, z: -1 }, 1)], Math.PI / 2, 0, false);
    assert.ok(Math.abs(at - (-1 - 1 + 1)) < 1e-15);
  });
});
