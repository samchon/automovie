import type { IAutoMovieBodyMeasure } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { HumanGapReachMeasure } from "./HumanGapReachMeasure";
import { humanGapHandingReach } from "./humanGapHandingReach";

const MEASURE: Pick<IAutoMovieBodyMeasure, HumanGapReachMeasure> = {
  upperArm: 0.3,
  forearm: 0.26,
  hand: 0.19,
  shoulderHeight: 1.42,
  chestDepth: 0.24,
};

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12, `${actual} against ${expected}`);
}

test("reaches a shoulder-high hand by the arm bent 35° at the elbow less half the chest", () => {
  // The forearm reaches to 0.4 of the hand: 0.336 m. By the law of cosines
  // with the elbow flexed 35°, the shoulder-to-grip span is
  // sqrt(0.09 + 0.112896 + 2 · 0.3 · 0.336 · cos 35°).
  const span: number = Math.sqrt(
    0.09 + 0.336 * 0.336 + 2 * 0.3 * 0.336 * Math.cos((35 * Math.PI) / 180),
  );
  near(humanGapHandingReach(MEASURE, 1.42), span - 0.12);
});

test("shortens the horizontal reach to a lower grip by the drop's right triangle", () => {
  const level: number = humanGapHandingReach(MEASURE, 1.42) + 0.12;
  for (const drop of [0.1, 0.3, 0.5]) {
    const lower: number = humanGapHandingReach(MEASURE, 1.42 - drop) + 0.12;
    near(lower * lower + drop * drop, level * level);
    // A raised grip is symmetric about the shoulder.
    near(humanGapHandingReach(MEASURE, 1.42 + drop), lower - 0.12);
  }
});

test("reaches no further than the chest's front past the arm's span", () => {
  assert.equal(humanGapHandingReach(MEASURE, 0), -0.12);
});
