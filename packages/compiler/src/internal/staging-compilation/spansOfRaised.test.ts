import type { IAutoMovieResolvedSpan } from "@automovie/interface";
import type { AutoMovieKinematicsBaseChecking } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IMovedFrame } from "./IMovedFrame";
import type { ISolvedKnot } from "./ISolvedKnot";
import { spansOfRaised } from "./spansOfRaised";

type IMiss = AutoMovieKinematicsBaseChecking.IMiss;
type IChecked = AutoMovieKinematicsBaseChecking.IChecked;

/** Number of a goal, and of two additions on one frame. */
const GOAL: number = 0;
const FIRST: number = 1;
const SECOND: number = 2;

const missOf = (statement: number, second: number, weight: number): IMiss => ({
  of: { type: "statement", statement: { path: ["goals", String(statement)], passes: [] } },
  statement,
  bodies: Int32Array.of(0),
  interval: { start: second, end: second },
  worst: second,
  remains: { value: weight, unit: "m" },
  weight,
  cells: { first: Math.floor(60 * second), weights: Float64Array.of(weight) },
  reads: [],
});

const answersOf = (misses: readonly IMiss[]): IChecked["answers"] =>
  ({ requirements: [{ violations: misses, holds: [], untested: [] }], supports: [], clearances: [] });

/** A look whose one span holds all of its misses. */
const lookAt = (...misses: readonly IMiss[]): Pick<IChecked, "answers" | "spans" | "violations"> => {
  const span: IAutoMovieResolvedSpan = {
    interval: { start: 0, end: 4 }, violated: { start: 0, end: 4 }, violations: Int32Array.from(misses.keys()), statements: Int32Array.of(FIRST), worst: 2,
    seconds: Float64Array.of(0, 4), price: 1, unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
  };
  return { answers: answersOf(misses), spans: [span], violations: misses };
};

const MOVED = [{ targets: [FIRST, SECOND].map((statement) => ({ statement, target: 0, interval: { start: 0, end: 4 } })) }] as unknown as readonly IMovedFrame[];

/** Work with a solve at a second that has answered an addition. */
const workAt = (second: number, statement: number, outcome: object) =>
  ({ knots: [{ second, parts: [{ answers: [{ statement, part: null, outcome }] }] }] as unknown as readonly ISolvedKnot[] });
const TAKEN = { type: "nearest", against: [{ type: "statement" }] };
const MET = { type: "met" };

const left = (...args: Parameters<typeof spansOfRaised>): readonly (readonly number[])[] => spansOfRaised(...args).map(({ violations }) => Array.from(violations));

describe("The spans that additions on frames ask for", (): void => {
  test("what was missed without them already asks for nothing", (): void => {
    const old: IMiss = missOf(GOAL, 1, 5);
    assert.deepEqual(left(lookAt(old), answersOf([old]), MOVED, []), []);
    assert.deepEqual(left(lookAt(old, missOf(FIRST, 2, 4)), answersOf([old]), MOVED, []), [[1]]);
    assert.deepEqual(left(lookAt(missOf(GOAL, 1, 6)), answersOf([old]), MOVED, []), [[0]]);
  });

  test("where something stronger stands against an addition beside its miss, that is the answer", (): void => {
    const look = lookAt(missOf(FIRST, 2, 4));
    const none = answersOf([]);
    assert.deepEqual(left(look, none, MOVED, [workAt(1, FIRST, TAKEN)]), []);
    // All additions on one frame stand and fall together.
    assert.deepEqual(left(look, none, MOVED, [workAt(3, SECOND, TAKEN)]), []);
    assert.deepEqual(left(look, none, MOVED, [workAt(1, FIRST, MET), workAt(3, FIRST, MET)]), [[0]]);
    // What did not come near by itself is worth another second between.
    assert.deepEqual(left(look, none, MOVED, [workAt(1, FIRST, { type: "nearest", against: [] })]), [[0]]);
  });

  test("a solve farther off says nothing about a miss", (): void => {
    const works = [workAt(0.5, FIRST, TAKEN), workAt(1, FIRST, MET), workAt(3, FIRST, MET)];
    assert.deepEqual(left(lookAt(missOf(FIRST, 2, 4)), answersOf([]), MOVED, works), [[0]]);
  });

  test("a wish that the additions have broken is asked for, whatever holds them back", (): void => {
    assert.deepEqual(left(lookAt(missOf(GOAL, 2, 4)), answersOf([]), MOVED, [workAt(2, FIRST, TAKEN)]), [[0]]);
  });
});
