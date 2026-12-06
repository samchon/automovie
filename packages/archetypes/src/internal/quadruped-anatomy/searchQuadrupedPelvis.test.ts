import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IQuadrupedPelvisHip } from "./IQuadrupedPelvisHip";
import { lowestQuadrupedPelvis } from "./lowestQuadrupedPelvis";
import { searchQuadrupedPelvis } from "./searchQuadrupedPelvis";

/** Half the pelvis's 8.2° range, radians. */
const HALF: number = (8.2 * Math.PI) / 360;

/** A hip half a metre below the joint with its goal ahead. */
const FRONT: IQuadrupedPelvisHip = {
  joint: { pivot: { x: 0.2, y: 1, z: 0 }, glenoid: { x: 0.2, y: 0.5, z: 0.05 } },
  goal: { x: 0.2, y: -0.4, z: 0.3 },
  reach: { minimum: 0, maximum: 1 },
};

/** The other hip with its goal behind. */
const BACK: IQuadrupedPelvisHip = {
  joint: { pivot: { x: -0.2, y: 1, z: 0 }, glenoid: { x: -0.2, y: 0.5, z: 0.05 } },
  goal: { x: -0.2, y: -0.5, z: -0.1 },
  reach: { minimum: 0, maximum: 1 },
};

describe("searchQuadrupedPelvis", (): void => {
  test("finds the turn whose joint bound no turn in the range beats", (): void => {
    const hips: readonly IQuadrupedPelvisHip[] = [FRONT, BACK];
    const best: number = searchQuadrupedPelvis(hips, 0);
    assert.ok(best >= -HALF && best <= HALF);
    const bound: number = lowestQuadrupedPelvis(hips, best, 0, true);
    for (let k: number = 0; k <= 1000; k++) {
      const angle: number = -HALF + (2 * HALF * k) / 1000;
      assert.ok(lowestQuadrupedPelvis(hips, angle, 0, true) <= bound + 1e-12, `${angle}`);
    }
  });

  test("stops at the range's end when the bound keeps rising past it", (): void => {
    // One hip whose goal lies far ahead: every turn toward it helps.
    const ahead: IQuadrupedPelvisHip = { ...FRONT, goal: { x: 0.2, y: -0.4, z: 0.9 } };
    assert.ok(Math.abs(Math.abs(searchQuadrupedPelvis([ahead], 0)) - HALF) < 1e-9);
  });
});
