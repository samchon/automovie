import type { IAutoMovieMotionHumanPreparedJoint, IAutoMovieMotionHumanPreparedRoot } from "@automovie/interface";

import { preparedCurve } from "../../../../../tooling/test-runner/src/support/motions/preparedCurve";
import { preparedMotion } from "../../../../../tooling/test-runner/src/support/motions/preparedMotion";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { stationaryMeetingBearing } from "./stationaryMeetingBearing";

const root = (start: number, end: number, patch: Partial<IAutoMovieMotionHumanPreparedRoot> = {}): IAutoMovieMotionHumanPreparedRoot => ({
  type: "root",
  start,
  end,
  position: preparedCurve.held(0, 0.9, 0),
  rotation: preparedCurve.held(0, 0, 0, 1),
  ...patch,
});
const joint = (start: number, end: number, patch: Partial<IAutoMovieMotionHumanPreparedJoint> = {}): IAutoMovieMotionHumanPreparedJoint => ({
  type: "joint",
  bone: "spine",
  start,
  end,
  angles: preparedCurve.held(5, 0, 0),
  blend: "replace",
  ...patch,
});

describe("stationaryMeetingBearing", () => {
  test("holds a part with no tracks, or only held replacing tracks spanning the window", () => {
    assert.equal(stationaryMeetingBearing(preparedMotion.part(), 1, 2), true);
    assert.equal(stationaryMeetingBearing(preparedMotion.part({ tracks: [root(0, 3), joint(1, 2)] }), 1, 2), true);
  });

  test("ignores tracks wholly before or after the window, touching its ends included", () => {
    const moving = preparedCurve.line(1, [0, 0, 0], [1, 0, 0]);
    const part = preparedMotion.part({ tracks: [root(0, 1, { position: moving }), joint(2, 3, { angles: moving })] });
    assert.equal(stationaryMeetingBearing(part, 1, 2), true);
  });

  test("refuses a track that moves, blends, is weighted or masked, or covers only part of the window", () => {
    const moving = preparedCurve.line(3, [0, 0, 0], [1, 0, 0]);
    for (const [i, track] of [
      root(0, 3, { position: moving }),
      root(0, 3, { input: "steer" }),
      root(0, 3, { weight: preparedCurve.held(1) }),
      joint(0, 3, { angles: moving }),
      joint(0, 3, { blend: "add" }),
      joint(0, 3, { mask: preparedCurve.held(1) }),
      joint(1.5, 3),
      root(0, 1.5),
    ].entries())
      assert.equal(stationaryMeetingBearing(preparedMotion.part({ tracks: [track] }), 1, 2), false, `case ${i}`);
  });
});
