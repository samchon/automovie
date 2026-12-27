import type { IAutoMovieQuantity } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { compareScores } from "../leg-solving/compareScores";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import type { ISolvedKnot } from "./ISolvedKnot";
import { scoreKnots } from "./scoreKnots";

type Answer = ISolvedKnot["parts"][number]["answers"][number];

/** Two statements of the ranks 1 and 2. */
const STAGING = {
  staging: TRIAL_SETTING,
  statements: [{ rank: 1 }, { rank: 2 }],
} as unknown as Parameters<typeof scoreKnots>[0];

function knotOf(...answers: readonly (readonly [statement: number, outcome: Answer["outcome"]])[]): ISolvedKnot {
  return {
    second: 0, asked: [], pose: { bodies: [] },
    parts: [{ answers: answers.map(([statement, outcome]) => ({ statement, pair: -1, part: null, outcome })) }] as unknown as ISolvedKnot["parts"],
  };
}

const nearest = (value: number, unit: IAutoMovieQuantity["unit"]): Answer["outcome"] =>
  ({ type: "nearest", remains: { value, unit }, against: [] });

test("misses of a place and a turn count in thousandths of their tolerances, the strongest rank first", (): void => {
  // The tolerances are 5 mm and 1 degree.
  assert.deepEqual(scoreKnots(STAGING, [
    knotOf([1, nearest(-0.01, "m")], [0, nearest(3, "deg")]),
    knotOf([1, nearest(0.02, "m")], [-1, nearest(2, "deg")]),
  ]), [{ rank: -Infinity, misses: [2000] }, { rank: 1, misses: [3000] }, { rank: 2, misses: [4000, 2000] }]);
});

test("what is met or misses a speed alone counts nothing, and what is undecided counts without an end", (): void => {
  assert.deepEqual(scoreKnots(STAGING, [
    knotOf([0, { type: "met", remains: { value: 0.001, unit: "m" }, by: "samples" }], [1, nearest(4, "m/s")]),
  ]), []);
  const open = scoreKnots(STAGING, [knotOf([1, { type: "undecided", reason: "No step helped.", termination: "stalled" }])]);
  assert.deepEqual(open, [{ rank: 2, misses: [Infinity] }]);
  assert.ok(compareScores(scoreKnots(STAGING, [knotOf([1, nearest(9, "m")])]), open) < 0);
  // A stronger rank decides before a greater miss of a weaker one.
  assert.ok(compareScores(open, scoreKnots(STAGING, [knotOf([0, nearest(0.006, "m")])])) < 0);
});
