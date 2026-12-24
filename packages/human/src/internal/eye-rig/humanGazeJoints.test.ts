import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_EYE_TURN } from "./HUMAN_EYE_TURN";
import { humanGazeJoints } from "./humanGazeJoints";

test("a full gaze goes as far as the mean adult's, and no farther than this eye", (): void => {
  const out = (outer: number): number =>
    humanGazeJoints({ outer }).find(({ channel }): boolean => channel === "eyeLookOutLeft")!.twist;
  assert.equal(out(55), HUMAN_EYE_TURN.outer);
  assert.equal(out(30), 30);
});
