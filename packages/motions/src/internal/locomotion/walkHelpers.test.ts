import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionWalk } from "../../templates/locomotion/walking/AutoMovieMotionWalk";
import { STAGE_START } from "../test/staging/STAGE_START";
import { numberOf } from "../test/staging/numberOf";
import { secondsOf } from "../test/staging/secondsOf";
import { walkHelpers } from "./walkHelpers";

const near = (value: unknown, expected: number): void => assert.ok(Math.abs(numberOf(value) - expected) <= 1e-9, `${JSON.stringify(value)} is not ${expected}`);

test("even steps and what goes along with them end later by a slower step, and each load comes between both feet", (): void => {
  const gait = { first: "right", loads: 0.35, lowers: -0.035, on: AutoMovieMotionWalk.ROLLS, body: "a", stood: STAGE_START, begins: "walks/begin", stops: "walks/end", by: "scene", step: 0.5, passes: 2, shared: 0.2, lifts: 0.05 } as const;
  const points = (seconds: number) => {
    const walks = AutoMovieMotionPassage.steps({ ...AutoMovieMotionWalk.evenSteps({ ...gait, seconds }), id: "walks", from: STAGE_START });
    const second = secondsOf(walks);
    // Within the act its moments have the label of its builder.
    return walkHelpers.goes({ ...gait, begins: "@Passage/begin", stops: "@Passage/end" }).map(({ at, shift }) => [second(at ?? assert.fail("no moment")), numberOf(shift?.z ?? 0)] as const);
  };
  // Behind the 0.35 s of the load a foot lands each half second, 0.05 s before the middle of the time in which both bear.
  const [quick, slow] = [points(0.5), points(0.7)];
  for (const [index, [second, way]] of ([[0, 0], [0.8, 0.25], [1.3, 0.75], [1.8, 1.25], [2.85, 1.75]] as const).entries()) { near(quick[index]?.[0], second); near(quick[index]?.[1], way); }
  for (const [index, second] of [0, 0.98, 1.68, 2.38, 3.85].entries()) near(slow[index]?.[0], second);
});
