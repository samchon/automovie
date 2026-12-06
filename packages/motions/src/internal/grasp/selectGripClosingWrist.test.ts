import type { IAutoMovieMotionHumanHand } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { selectGripClosingWrist } from "./selectGripClosingWrist";

const ASKED: IAutoMovieMotionHumanHand.IWrist = wrist(0, 0);
const NEAR: IAutoMovieMotionHumanHand.IWrist = wrist(0.003, 3);

test("keeps the grasp at the reach tolerance without testing its alternative", (): void => {
  assert.equal(selectGripClosingWrist(ASKED, NEAR, 1, 1, unexpected), ASKED);
});

test("takes the nearby displayed wrist only when it can close", (): void => {
  const selected = selectGripClosingWrist(ASKED, NEAR, 2, 1, (candidate) => {
    assert.equal(candidate, NEAR);
    return true;
  });

  assert.equal(selected, NEAR);
  assert.equal(selectGripClosingWrist(ASKED, NEAR, 2, 1, () => false), ASKED);
});

test("skips closure for a displayed wrist outside either site bound", (): void => {
  for (const shown of [wrist(0.02, 3), wrist(0.003, 12)]) {
    assert.equal(selectGripClosingWrist(ASKED, shown, 2, 1, unexpected), ASKED);
  }
});

function wrist(x: number, degrees: number): IAutoMovieMotionHumanHand.IWrist {
  const half = (degrees * Math.PI) / 360;
  return {
    point: { x, y: 0, z: 0 },
    rotation: { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) },
  };
}

function unexpected(): never {
  assert.fail("The displayed wrist did not qualify for a closure check.");
}
