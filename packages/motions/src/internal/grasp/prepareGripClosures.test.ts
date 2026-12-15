import type { IAutoMovieMotionHumanGrip, IAutoMovieMotionHumanHand } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { ORIGIN } from "../reference-frames/ORIGIN";
import { prepareGripClosures } from "./prepareGripClosures";

test("retains the exact winning digits and isolates a changed scratch wrist", (): void => {
  let runs: number = 0;
  const hand: IAutoMovieMotionHumanHand.IWrist = {
    point: { ...ORIGIN.position }, rotation: { ...ORIGIN.rotation },
  };
  const result: IAutoMovieMotionHumanGrip.ICloseResult = { joints: {}, gaps: { Index: 0 } };
  const screen: ReturnType<typeof prepareGripClosures> = prepareGripClosures(
    (wrist: IAutoMovieMotionHumanHand.IWrist): IAutoMovieMotionHumanGrip.ICloseResult | null => {
      ++runs;
      return Object.is(wrist.point.x, 0) && Object.is(wrist.rotation.z, 0) ? result : null;
    },
  );
  assert.equal(screen.known(hand), undefined);
  assert.ok(screen.accepts(hand));
  assert.equal(screen.known({ point: { ...hand.point }, rotation: { ...hand.rotation } }), result);
  assert.equal(runs, 1);
  hand.point.x = -0;
  assert.equal(screen.accepts(hand), false);
  assert.equal(screen.accepts(hand), false);
  hand.point.x = 0;
  hand.rotation.z = -0;
  assert.equal(screen.known(hand), undefined);
  assert.equal(screen.accepts(hand), false);
  hand.rotation.z = 0;
  assert.equal(screen.known(hand), result);
  assert.equal(runs, 3);
});
