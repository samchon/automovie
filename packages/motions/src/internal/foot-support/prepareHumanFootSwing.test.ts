import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { qclose } from "../../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanFootLowest } from "./prepareHumanFootLowest";
import { prepareHumanFootSwing } from "./prepareHumanFootSwing";

describe("prepareHumanFootSwing", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const rounding: number = 1e-9;
  const clearance: number = 0.05;
  const from: IAutoMovieMotionHumanFoot.IPlacement = {
    ankle: { x: 0.1, y: 0.08, z: 0 },
    rotation: AutoMovieEngineQuaternion.identity(),
  };
  const to: IAutoMovieMotionHumanFoot.IPlacement = {
    ankle: { x: 0.1, y: 0.08, z: 0.4 },
    rotation: AutoMovieEngineQuaternion.identity(),
  };
  const tipped: IAutoMovieMotionHumanFoot.IPlacement = {
    ...to,
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-30),
  };

  test("starts and ends on the prescribed ankle placements", (): void => {
    const flat = prepareHumanFootSwing(body, "left", from, to, clearance);
    assert.ok(vclose(flat(0).ankle, from.ankle, rounding));
    assert.ok(vclose(flat(1).ankle, to.ankle, rounding));
  });

  test("places a level swing's ankle halfway forward and one clearance up", (): void => {
    // Minimum-jerk travel is half done at mid-swing, where the half-sine lift peaks.
    const flat = prepareHumanFootSwing(body, "left", from, to, clearance);
    assert.ok(vclose(flat(0.5).ankle, { x: 0.1, y: 0.08 + clearance, z: 0.2 }, rounding));
  });

  test("clears the blended sole heights by the half-sine lift while turning, and lands tipped", (): void => {
    const turn = prepareHumanFootSwing(body, "left", from, tipped, clearance);
    const lowest: (foot: IAutoMovieMotionHumanFoot.IPlacement) => number =
      prepareHumanFootLowest(body, "left");
    const low0: number = lowest(from);
    const low1: number = lowest(tipped);
    for (let tenth: number = 0; tenth <= 10; ++tenth) {
      const ratio: number = tenth / 10;
      // Flash and Hogan's minimum-jerk share, 10u³ − 15u⁴ + 6u⁵.
      const traveled: number = ratio ** 3 * (10 - 15 * ratio + 6 * ratio ** 2);
      const height: number = low0 + (low1 - low0) * traveled;
      assert.ok(
        lowest(turn(ratio)) >= height + clearance * Math.sin(Math.PI * ratio) - rounding,
        `tenth ${tenth}`,
      );
    }
    const landed: IAutoMovieMotionHumanFoot.IPlacement = turn(1);
    assert.ok(vclose(landed.ankle, tipped.ankle, rounding));
    assert.ok(qclose(landed.rotation, tipped.rotation, rounding));
    assert.ok(nclose(lowest(landed), low1, rounding));
  });
});
