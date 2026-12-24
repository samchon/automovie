import type { AutoMovieKinematicsBaseChecking } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { worsenedMisses } from "./worsenedMisses";

type IMiss = AutoMovieKinematicsBaseChecking.IMiss;
type IAnswer = AutoMovieKinematicsBaseChecking.IAnswer;

const answerWith = (...violations: readonly IMiss[]): IAnswer => ({ violations, holds: [], untested: [] });
const asked = (answer: IAnswer) => ({ requirements: [answer], supports: [], clearances: [] });

/** A miss in cells of time that follow each other, as counts of tolerances. */
const miss = (first: number, ...weights: readonly number[]): IMiss => ({
  of: { type: "statement", statement: { path: ["goals", "0"], passes: [] } },
  statement: 0,
  bodies: Int32Array.of(0),
  interval: { start: first / 60, end: (first + weights.length) / 60 },
  worst: first / 60,
  remains: { value: Math.max(...weights), unit: "m" },
  weight: Math.max(...weights),
  cells: { first, weights: Float64Array.from(weights) },
  reads: [],
});

describe("What one movement misses by more than another one", (): void => {
  test("a miss that nobody had is worse, and one within its tolerance is none", (): void => {
    const missed: IMiss = miss(60, 0.5, 2);
    assert.deepEqual(worsenedMisses(asked(answerWith()), asked(answerWith(missed, miss(90, 1, 0.9)))), [missed]);
  });

  test("the same count of tolerances is no worse, and one more in any cell is", (): void => {
    const before = asked(answerWith(miss(60, 3, 2.1, 5)));
    assert.deepEqual(worsenedMisses(before, asked(answerWith(miss(60, 2.5, 2.9, 5)))), []);
    const more: IMiss = miss(60, 1, 3.1, 1);
    assert.deepEqual(worsenedMisses(before, asked(answerWith(more))), [more]);
  });

  test("cells are compared by their time, also between misses that begin elsewhere", (): void => {
    const before = asked(answerWith(miss(60, 4, 9), miss(62, 6)));
    assert.deepEqual(worsenedMisses(before, asked(answerWith(miss(61, 9, 6)))), []);
    const later: IMiss = miss(61, 9, 7);
    assert.deepEqual(worsenedMisses(before, asked(answerWith(later))), [later]);
  });

  test("the balance and the distances are compared like the statements", (): void => {
    const missed: IMiss = miss(60, 2);
    const nothing = { requirements: [], supports: [answerWith()], clearances: [answerWith()] };
    assert.deepEqual(worsenedMisses(nothing, { requirements: [], supports: [answerWith(missed)], clearances: [answerWith(missed)] }), [missed, missed]);
  });
});
