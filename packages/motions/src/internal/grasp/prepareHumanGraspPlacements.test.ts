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

  // Widening 12 turns by 9 tilts reads each previous pair once. If a
  // duplicate was authored, preserve the first placement's identity.
  let reads: number = 0;
  const tracked: IHumanGraspPlacement = {
    ...narrow[0]!,
    get turn(): number {
      ++reads;
      return 0;
    },
  };
  const expanded: readonly IHumanGraspPlacement[] = prepareHumanGraspPlacements(
    [0, 30, -30, 60, -60, 90, -90, 120, -120, 150, -150, 180],
    [0, 15, -15, 30, -30, 45, -45, 60, -60],
    at,
    [tracked, ...narrow],
  );
  assert.equal(reads, 1);
  assert.equal(expanded[0], tracked);
  assert.equal(expanded[9], narrow[1]);
  assert.equal(calls.length, 6 + 108 - 2);
});
