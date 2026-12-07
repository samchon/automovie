import type { IAutoMovieMotionHumanWalkGait } from "@automovie/interface";

import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { walkWalking } from "./walkWalking";

describe("walkWalking", () => {
  test("publishes Perry & Burnfield arm swing, Winter mid-swing ankle lift and Thorstensson trunk lean", () => {
    const gait: IAutoMovieMotionHumanWalkGait = walkWalking(0.25);
    // Winter segment shares (thigh 0.245, shank 0.246 of stature over 0.530 hip) at 20 deg hip and 42.5 deg knee.
    const expectedLift: number =
      (0.245 * (1 - Math.cos((20 * Math.PI) / 180)) +
        0.246 * (1 - Math.cos((-22.5 * Math.PI) / 180))) /
      0.53;
    assert.equal(gait.froude, 0.25);
    assert.equal(gait.swing, 0.8);
    assert.ok(nclose(gait.lift, expectedLift, 1e-12));
    assert.deepEqual(gait.arms, { shoulder: 15, elbow: 22.5, swing: 7.5 });
    assert.equal(gait.lean, 3);
  });

  test("scales step length as 1.2 Fr^0.25 capped at sin(28 deg) + sin(20 deg)", () => {
    const gait: IAutoMovieMotionHumanWalkGait = walkWalking(0.25);
    const cap: number =
      Math.sin((28 * Math.PI) / 180) + Math.sin((20 * Math.PI) / 180);
    assert.equal(gait.step(0), 0);
    assert.ok(nclose(gait.step(1 / 16), 0.6, 1e-12));
    assert.ok(nclose(gait.step(100), cap, 1e-12));
  });
});
