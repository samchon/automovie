import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IQuadrupedPelvisHip } from "./IQuadrupedPelvisHip";
import { lowestQuadrupedPelvis } from "./lowestQuadrupedPelvis";
import { searchQuadrupedPelvis } from "./searchQuadrupedPelvis";
import { turnQuadrupedPelvis } from "./turnQuadrupedPelvis";

/** One hip half a metre below the joint with its goal ahead. */
const HIPS: readonly IQuadrupedPelvisHip[] = [
  {
    joint: { pivot: { x: 0.2, y: 1, z: 0 }, glenoid: { x: 0.2, y: 0.5, z: 0 } },
    goal: { x: 0.2, y: -0.4, z: 0.5 },
    reach: { minimum: 0, maximum: 1 },
  },
];

describe("turnQuadrupedPelvis", (): void => {
  test("leaves the pelvis at rest when the rest hips reach", (): void => {
    const rest: number = lowestQuadrupedPelvis(HIPS, 0, 0, false);
    assert.equal(turnQuadrupedPelvis(HIPS, rest, 0), 0);
    assert.equal(turnQuadrupedPelvis(HIPS, rest - 0.01, 0), 0);
  });

  test("turns only as far as the chosen root needs", (): void => {
    const rest: number = lowestQuadrupedPelvis(HIPS, 0, 0, false);
    const best: number = searchQuadrupedPelvis(HIPS, 0);
    const height: number = (rest + lowestQuadrupedPelvis(HIPS, best, 0, false)) / 2;
    const turn: number = turnQuadrupedPelvis(HIPS, height, 0);
    assert.ok(Math.sign(turn) === Math.sign(best) && Math.abs(turn) < Math.abs(best));
    assert.ok(lowestQuadrupedPelvis(HIPS, turn, 0, false) >= height);
    assert.ok(lowestQuadrupedPelvis(HIPS, turn * (1 - 1e-9), 0, false) < height);
  });

  test("returns the best turn when none lets the hips reach the root", (): void => {
    assert.equal(turnQuadrupedPelvis(HIPS, 10, 0), searchQuadrupedPelvis(HIPS, 0));
  });
});
