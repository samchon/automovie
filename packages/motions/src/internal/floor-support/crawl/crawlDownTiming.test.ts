import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { crawlDownTiming } from "./crawlDownTiming";

describe("crawlDownTiming", () => {
  function posture(knee: number, shoulder: number): IAutoMovieMotionHumanPosture {
    return {
      root: { x: 0, y: 1, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: {
        leftLowerLeg: [knee, 0, 0],
        rightLowerLeg: [knee, 0, 0],
        leftUpperArm: [shoulder, 0, 0],
        rightUpperArm: [shoulder, 0, 0],
      },
      limbs: {},
    };
  }

  test("starts at zero and gives the first transition the sitting seconds", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const times: number[] = crawlDownTiming(body, [posture(0, 0), posture(-60, 0), posture(-60, 40)], 0.8);
    assert.equal(times[0], 0);
    assert.ok(Math.abs(times[1]! - 0.8) <= 1e-12);
    assert.ok(times[2]! > times[1]!);
  });

  test("spends no time on a transition whose limbs do not travel", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const times: number[] = crawlDownTiming(body, [posture(0, 0), posture(-60, 0), posture(-60, 0), posture(-60, 40)], 0.8);
    assert.equal(times[2], times[1]);
    assert.ok(times[3]! > times[2]!);
  });

  test("keeps every transition at the first one's pace, so the times scale with the sitting seconds", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const keys: IAutoMovieMotionHumanPosture[] = [posture(0, 0), posture(-60, 0), posture(-60, 40), posture(-90, 70)];
    const slow: number[] = crawlDownTiming(body, keys, 1.6);
    const fast: number[] = crawlDownTiming(body, keys, 0.8);
    for (let i: number = 0; i < keys.length; ++i)
      assert.ok(Math.abs(slow[i]! - 2 * fast[i]!) <= 1e-12, `${i}`);
  });
});
