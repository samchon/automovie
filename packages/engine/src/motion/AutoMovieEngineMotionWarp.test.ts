import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieEngineMotionWarp } from "../index";

describe("AutoMovieEngineMotionWarp.admit", (): void => {
  /**
   * `AutoMovieEngineMotionWarp.admit` refuses a warp that bends its authored path
   * further than the declared share of its travel or the declared turn, with the
   * asked amount and the limit, and admits one within both.
   *
   * Scenarios:
   *
   * 1. A 0.3 m translation over 2 m of travel with a 0.2 stretch limit (0.4 m)
   *    and a 10 degree turn within 15 is admitted.
   * 2. A 0.5 m translation, (0.3, 0, 0.4), asks more than 0.4 m: refused as
   *    `stretch`, asked 0.5, limit 0.4.
   * 3. A 20 degree turn within the stretch limit is refused as `turn`, asked 20,
   *    limit 15.
   * 4. Exact bounds are admitted. Stretch takes priority if both limits fail.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Names both limits, their boundaries and the order of refusal.
   * @evidence contracts/development/testing.md#behavioral-verification Calls the public admit operation with feasible and infeasible displacements and checks the reported violated bound.
   * @evidence contracts/development/testing.md#independent-expectations Uses a 3-4-5 displacement, the known travel times the stated share and the absolute yaw.
   */
  test("`AutoMovieEngineMotionWarp.admit` refuses a warp that bends its authored path further than the declared share of its travel or the declared turn, with the asked amount and the limit, and admits one within both", (): void => {
    const limits: AutoMovieEngineMotionWarp.IAdmitLimits = {
      stretch: 0.2,
      turn: 15,
    };

    // 1.
    assert.deepEqual(AutoMovieEngineMotionWarp.admit(
        { translation: { x: 0, y: 0, z: 0.3 }, yaw: 10 },
        2,
        limits,
      ), { success: true }, "a warp within both limits is admitted");

    // 2.
    const far:
      | AutoMovieEngineMotionWarp.IAdmitted
      | AutoMovieEngineMotionWarp.IRefused = AutoMovieEngineMotionWarp.admit(
        { translation: { x: 0.3, y: 0, z: 0.4 }, yaw: -20 },
        2,
        limits,
      );
    assert.ok(far.success === false &&
        far.type === "stretch" &&
        Math.abs(far.asked - 0.5) <= 1e-12 &&
        Math.abs(far.limit - 0.4) <= 1e-12, "a stretch beyond the limit is refused with both amounts");

    // 3.
    assert.deepEqual(AutoMovieEngineMotionWarp.admit(
        { translation: { x: 0, y: 0, z: 0.1 }, yaw: -20 },
        2,
        limits,
      ), { success: false, type: "turn", asked: 20, limit: 15 }, "a turn beyond the limit is refused");

    assert.deepEqual(AutoMovieEngineMotionWarp.admit(
        { translation: { x: 0, y: 0.4, z: 0 }, yaw: -15 },
        2,
        limits,
      ), { success: true }, "both exact limits are admitted");
  });
});
