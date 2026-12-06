import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IQuadrupedPelvisHip } from "./IQuadrupedPelvisHip";
import { highQuadrupedPelvis } from "./highQuadrupedPelvis";
import { lowestQuadrupedPelvis } from "./lowestQuadrupedPelvis";

/** Half the pelvis's 8.2° range, radians. */
const HALF: number = (8.2 * Math.PI) / 360;

/** A hip half a metre below the joint, its goal at a fore-aft offset. */
function hip(x: number, lean: number, z: number, maximum: number): IQuadrupedPelvisHip {
  return {
    joint: { pivot: { x, y: 1, z: 0 }, glenoid: { x, y: 0.5, z: lean } },
    goal: { x, y: -0.4, z },
    reach: { minimum: 0, maximum },
  };
}

describe("highQuadrupedPelvis", (): void => {
  test("is the best joint bound any one turn in the range gives both hips", (): void => {
    const hips: readonly IQuadrupedPelvisHip[] = [hip(0.2, 0.05, 0.3, 1), hip(-0.2, 0.05, -0.1, 1)];
    const high: number = highQuadrupedPelvis(hips);
    let best: number = -Infinity;
    for (let k: number = 0; k <= 4000; k++)
      best = Math.max(best, lowestQuadrupedPelvis(hips, -HALF + (2 * HALF * k) / 4000, 0, false));
    assert.ok(high >= best - 1e-9 && high <= best + 1e-6);
  });

  test("keeps the rest bound when both hips hang straight over their goals", (): void => {
    // Any turn lifts a hip hanging under its joint and moves it off its goal.
    const hips: readonly IQuadrupedPelvisHip[] = [hip(0.2, 0, 0, 1), hip(-0.2, 0, 0, 1)];
    assert.ok(Math.abs(highQuadrupedPelvis(hips) - 0.1) < 1e-12);
  });

  test("is negative infinity when no turn lets every hip reach", (): void => {
    assert.equal(highQuadrupedPelvis([hip(0.2, 0, 3, 1), hip(-0.2, 0, 0, 1)]), -Infinity);
  });
});
