import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanWalkGait } from "@automovie/interface";

import { walkWalking } from "./walkWalking";

describe("walkWalking", () => {
  test("scales step length as 1.2 Fr^0.25 capped at sin(28 deg) + sin(20 deg)", () => {
    const gait: IAutoMovieMotionHumanWalkGait = walkWalking(0.25);
    const cap: number =
      Math.sin((28 * Math.PI) / 180) + Math.sin((20 * Math.PI) / 180);
    assert.equal(gait.step(0), 0);
    assert.ok(nclose(gait.step(1 / 16), 0.6, 1e-12));
    assert.ok(nclose(gait.step(100), cap, 1e-12));
  });
});
