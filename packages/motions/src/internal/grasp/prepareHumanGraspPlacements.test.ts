import type { IAutoMovieMotionHumanHand } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { ORIGIN } from "../reference-frames/ORIGIN";
import type { IHumanGraspPlacement } from "./IHumanGraspPlacement";
import { prepareHumanGraspPlacements } from "./prepareHumanGraspPlacements";

test("a wider grasp search prepares only missing turn and tilt pairs", (): void => {
  const calls: number[][] = [];
  const at = (turn: number) => (tilt: number): IAutoMovieMotionHumanHand.IWrist => {
    calls.push([turn, tilt]);
    return { point: ORIGIN.position, rotation: ORIGIN.rotation };
  };
  const narrow: readonly IHumanGraspPlacement[] =
    prepareHumanGraspPlacements([0, 30], [0], at);
  const wide: readonly IHumanGraspPlacement[] =
    prepareHumanGraspPlacements([30, 0, -30], [0, 10], at, narrow);
  assert.deepEqual(calls, [[0, 0], [30, 0], [30, 10], [0, 10], [-30, 0], [-30, 10]]);
  assert.equal(wide[0], narrow[1]);
  assert.equal(wide[2], narrow[0]);
  assert.equal(wide[5]!.turn, -30);
  assert.equal(wide[5]!.tilt, 10);
});
