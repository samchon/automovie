import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanFootPivotPlacement } from "../../foot-support/prepareHumanFootPivotPlacement";
import type { IKneelFootKey } from "./IKneelFootKey";
import { prepareKneelFoot } from "./prepareKneelFoot";

describe("prepareKneelFoot", () => {
  const flat: IKneelFootKey = {
    at: { x: 0.1, y: 0, z: 0 },
    heading: 0,
    pitch: 0,
    toes: 0,
    planted: true,
  };
  const same = (
    actual: IAutoMovieMotionHumanFoot.IPlacement,
    expected: IAutoMovieMotionHumanFoot.IPlacement,
  ): void => {
    const a = actual.ankle, e = expected.ankle;
    assert.ok(Math.hypot(a.x - e.x, a.y - e.y, a.z - e.z) <= 1e-12, `${a.x} ${a.y} ${a.z}`);
    const q = actual.rotation, r = expected.rotation;
    assert.ok(Math.abs(Math.abs(q.x * r.x + q.y * r.y + q.z * r.z + q.w * r.w) - 1) <= 1e-12);
  };

  test("pivots a staying foot about its toes' joint, planted throughout", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const pivotAt = prepareHumanFootPivotPlacement(body, "left", { type: "socket", socket: "mtp" });
    const raised: IKneelFootKey = { ...flat, pitch: -40, toes: 40 };
    const foot = prepareKneelFoot(body, "left", flat, raised, 0.05);
    for (const ratio of [0, 0.25, 1]) {
      const read = foot(ratio, 0.5);
      assert.equal(read.planted, true);
      assert.equal(read.toes, 40 * ratio);
      same(read.placement, pivotAt(flat.at, 0, -40 * ratio));
    }
  });

  test("swings a stepping flat foot from key to key, raised by the clearance at mid-step", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const pivotAt = prepareHumanFootPivotPlacement(body, "left", { type: "socket", socket: "mtp" });
    const ahead: IKneelFootKey = { ...flat, at: { x: 0.1, y: 0, z: 0.4 } };
    const foot = prepareKneelFoot(body, "left", flat, ahead, 0.05);
    const ground = prepareKneelFoot(body, "left", flat, ahead, 0);
    same(foot(0, 0).placement, pivotAt(flat.at, 0, 0));
    same(foot(1, 1).placement, pivotAt(ahead.at, 0, 0));
    assert.deepEqual([foot(0, 0).planted, foot(0.5, 0.5).planted, foot(1, 1).planted], [true, false, true]);
    // 4 c l (1 - l) at l = 1/2 is the clearance itself.
    const lifted: number = foot(0.5, 0.5).placement.ankle.y - ground(0.5, 0.5).placement.ankle.y;
    assert.ok(Math.abs(lifted - 0.05) <= 1e-12, `${lifted}`);
  });

  test("lands a foot heel up on its toe pads four fifths into the step, planted from then", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const back: IKneelFootKey = { ...flat, at: { x: 0.1, y: 0, z: -0.4 }, pitch: -50, toes: 50 };
    const foot = prepareKneelFoot(body, "left", flat, back, 0.05);
    // The landing share is the step's end at four fifths of its linear time.
    const landed = foot(0.8, 0.8);
    assert.equal(landed.planted, true);
    assert.equal(landed.toes, 50);
    same(landed.placement, foot(1, 1).placement);
    // Halfway to the landing, the minimum-jerk share is a half.
    const mid = foot(0.4, 0.4);
    assert.equal(mid.planted, false);
    assert.ok(Math.abs(mid.toes - 25) <= 1e-12, `${mid.toes}`);
  });
});
