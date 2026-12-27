import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanHandFrame } from "../IHumanHandFrame";
import { humanHandJointsToward } from "./humanHandJointsToward";

const FRAME: IHumanHandFrame = { along: [1, 0, 0], across: [0, 1, 0], palmar: [0, 0, 1] };
// The same frame turned a quarter about +x: y to z, z to -y.
const TURNED: IHumanHandFrame = { along: [1, 0, 0], across: [0, 0, 1], palmar: [0, -1, 0] };

test("spreads to the side of the thumb and bends toward the palm", (): void => {
  near(humanHandJointsToward(FRAME, 0, 0), [1, 0, 0]);
  near(humanHandJointsToward(FRAME, 90, 0), [0, 1, 0]);
  near(humanHandJointsToward(FRAME, 30, 90), [0, 0, 1]);
});

test("follows the frame of the hand with a unit direction", (): void => {
  const [a, b]: AutoMovieVector3Tuple[] = [FRAME, TURNED].map((frame) => humanHandJointsToward(frame, -26.1, 21.5));
  assert.ok(Math.abs(AutoMovieGeometryMath.hypot(...a!) - 1) <= 1e-12);
  near(b!, [a![0], -a![2], a![1]]);
});

function near(actual: AutoMovieVector3Tuple, expected: AutoMovieVector3Tuple): void {
  actual.forEach((value: number, k: number): void =>
    assert.ok(Math.abs(value - expected[k]!) <= 1e-12, `${actual} vs ${expected}`));
}
