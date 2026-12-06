import type { IAutoMovieMotionHumanLimits, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { rightHumanHeadPlacement } from "./rightHumanHeadPlacement";

describe("rightHumanHeadPlacement", () => {
  const limits = {
    neck: { flexion: { minimum: -40, maximum: 40 } },
    head: { flexion: { minimum: -30, maximum: 30 } },
  } as unknown as IAutoMovieMotionHumanLimits["joints"];
  const posture = (neck: number, head: number): IAutoMovieMotionHumanPosture =>
    ({ root: { x: 0, y: 0, z: 0 }, joints: { neck: [neck, 2, 3], head: [head, 4, 5], spine: [7, 0, 0] } }) as unknown as IAutoMovieMotionHumanPosture;

  test("shares a small pitch evenly between the neck and the head", () => {
    const righted = rightHumanHeadPlacement(posture(0, 0), 20, limits);
    assert.deepEqual([righted.joints.neck, righted.joints.head], [[10, 2, 3], [10, 4, 5]]);
  });

  test("fills the head's range and gives the neck the rest", () => {
    // An even share of 50 degrees would carry the head 15 past its range.
    const righted = rightHumanHeadPlacement(posture(0, 20), 50, limits);
    // The head has 10 degrees of room left and the neck 40.
    assert.deepEqual([righted.joints.neck![0], righted.joints.head![0]], [40, 30]);
  });

  test("stops at both ranges' ends, in either direction", () => {
    assert.deepEqual(
      [rightHumanHeadPlacement(posture(0, 0), 100, limits).joints.neck![0], rightHumanHeadPlacement(posture(0, 0), 100, limits).joints.head![0]],
      [40, 30],
    );
    assert.deepEqual(
      [rightHumanHeadPlacement(posture(0, 0), -100, limits).joints.neck![0], rightHumanHeadPlacement(posture(0, 0), -100, limits).joints.head![0]],
      [-40, -30],
    );
  });

  test("leaves the other joints", () => {
    assert.deepEqual(rightHumanHeadPlacement(posture(0, 0), 20, limits).joints.spine, [7, 0, 0]);
  });
});
