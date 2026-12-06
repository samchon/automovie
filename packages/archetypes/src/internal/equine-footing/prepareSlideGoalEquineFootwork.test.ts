import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IQuadrupedRidePoseGoal } from "../quadruped-placement/IQuadrupedRidePoseGoal";
import type { IEquineFootworkSlide } from "./IEquineFootworkSlide";
import { prepareSlideGoalEquineFootwork } from "./prepareSlideGoalEquineFootwork";

const NEUTRAL: IAutoMovieVector3 = { x: 0.25, y: 0, z: -0.5 };
const SLIDE: IEquineFootworkSlide = { from: 1, contact: 3, advance: 0.25 };
const GOAL: IQuadrupedRidePoseGoal = {
  x: 0.5,
  z: 0.25,
  lift: 0.125,
  fold: 30,
  orientation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
};

function orientation(goal: IQuadrupedRidePoseGoal): IAutoMovieQuaternion {
  if (goal.orientation === undefined)
    throw new Error("the gait's orientation is kept");
  return goal.orientation;
}

describe("prepareSlideGoalEquineFootwork", (): void => {
  const slid: (
    t: number,
    goal: IQuadrupedRidePoseGoal,
  ) => IQuadrupedRidePoseGoal = prepareSlideGoalEquineFootwork(SLIDE, NEUTRAL);

  test("leaves the gait's goal alone before the slide and without one", (): void => {
    assert.equal(slid(1, GOAL), GOAL);
    assert.equal(
      prepareSlideGoalEquineFootwork(undefined, NEUTRAL)(2, GOAL),
      GOAL,
    );
  });

  test("plants the hoof flat and unfolded at its advanced neutral from contact on", (): void => {
    for (const t of [3, 9]) {
      const planted: IQuadrupedRidePoseGoal = slid(t, GOAL);
      assert.equal(planted.x, 0.25);
      assert.equal(planted.z, -0.25);
      assert.equal(planted.lift, 0);
      assert.equal(planted.fold, 0);
      assert.ok(Math.abs(orientation(planted).y) < 1e-15);
    }
  });

  test("blends halfway at the middle of the eased approach", (): void => {
    const half: IQuadrupedRidePoseGoal = slid(2, GOAL);
    assert.equal(half.x, 0.375);
    assert.equal(half.z, 0);
    assert.equal(half.lift, 0.0625);
    assert.equal(half.fold, 15);
    // Half of a quarter turn about up is an eighth.
    assert.ok(Math.abs(orientation(half).y - Math.sin(Math.PI / 8)) < 1e-15);
  });

  test("adds no lateral or orientation channel the gait left out", (): void => {
    assert.deepEqual(slid(2, { z: 0.25, lift: 0, fold: 0 }), {
      z: 0,
      lift: 0,
      fold: 0,
    });
  });
});
