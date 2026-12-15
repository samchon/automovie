import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { prepareHumanArmChainBlend } from "./prepareHumanArmChainBlend";

test("clamps both ends and blends the elbow without turning a stationary hand or shoulder", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const start: IAutoMovieMotionHumanArmClearance.IArm = {
    upper: [15, 0, 0], lower: [20, 0, 0], hand: [-5, 0, 0],
  };
  for (const side of ["left", "right"] as const) {
    const read: ReturnType<ReturnType<typeof prepareHumanArmChainBlend>> =
      prepareHumanArmChainBlend(body, side)(start, { ...start, lower: [60, 0, 0] });
    for (const [ratio, elbow] of [[2, 60], [0.5, 40], [-1, 20], [0.25, 30], [0.5, 40]] as const) {
      const arm: IAutoMovieMotionHumanArmClearance.IArm = read(ratio);
      assert.ok(nclose(arm.lower[0], elbow), side);
      assert.ok(nclose(arm.upper[0], 15) && nclose(arm.hand[0], -5));
      for (const angles of [arm.upper, arm.lower, arm.hand])
        assert.ok(nclose(angles[1], 0) && nclose(angles[2], 0));
    }
  }
});
