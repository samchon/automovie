import type { IAutoMovieMotionHumanWalkGait } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { WALK_ELBOW } from "./WALK_ELBOW";
import { WALK_ELBOW_SWING } from "./WALK_ELBOW_SWING";
import { WALK_LEAN } from "./WALK_LEAN";
import { WALK_LIFT } from "./WALK_LIFT";
import { WALK_SHOULDER } from "./WALK_SHOULDER";
import { walkLongestStep } from "./walkLongestStep";
import { walkWalking } from "./walkWalking";

test("walks at the given Froude number with the walk's own swing, lift, arms and lean", () => {
  const gait: IAutoMovieMotionHumanWalkGait = walkWalking(0.25);
  assert.equal(gait.froude, 0.25);
  assert.equal(gait.swing, 0.8);
  assert.equal(gait.lift, WALK_LIFT);
  assert.deepEqual(gait.arms, { shoulder: WALK_SHOULDER, elbow: WALK_ELBOW, swing: WALK_ELBOW_SWING });
  assert.equal(gait.lean, WALK_LEAN);
});

test("steps 1.2 leg lengths times the Froude number's fourth root, up to the longest step", () => {
  const gait: IAutoMovieMotionHumanWalkGait = walkWalking(0.25);
  // The fourth root of 1/16 is one half.
  assert.equal(gait.step(1 / 16), Math.min(walkLongestStep(), 0.6));
  assert.equal(gait.step(0), 0);
  assert.equal(gait.step(100), walkLongestStep());
});
