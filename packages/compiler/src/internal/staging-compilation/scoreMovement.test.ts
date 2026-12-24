import type { IAutoMovieResolvedStatement, IAutoMovieStagingOpponent } from "@automovie/interface";
import type { AutoMovieKinematicsBaseChecking } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IMovementScore } from "./IMovementScore";
import { compareScores } from "./compareScores";
import { scoreMovement } from "./scoreMovement";

type IMiss = AutoMovieKinematicsBaseChecking.IMiss;

/** A relation, a goal and an addition. */
const STATEMENTS = [
  { rank: 100, statement: { type: "relation" } },
  { rank: 1000, statement: { type: "goal" } },
  { rank: null, statement: { type: "addition" } },
] as unknown as readonly IAutoMovieResolvedStatement[];

const score = (...misses: readonly IMiss[]): IMovementScore =>
  scoreMovement({ statements: STATEMENTS }, { answers: { requirements: [{ violations: misses, holds: [], untested: [] }], supports: [] } });

const miss = (statement: number, weight: number, start: number, end: number): IMiss => ({
  of: { type: "statement", statement: { path: ["goals", "0"], passes: [] } },
  statement,
  bodies: Int32Array.of(0),
  interval: { start, end },
  worst: start,
  remains: { value: weight, unit: "m" },
  weight,
  reads: [],
});

const limit = (field: string, weight: number): IMiss => {
  const of: IAutoMovieStagingOpponent = { type: "limit", body: "a", part: "hinge", field, limit: { value: 1, unit: "m" } };
  return { ...miss(-1, weight, 1, 1), of };
};

describe("What a movement misses, as whole numbers", (): void => {
  test("one tolerance is nothing, and more is counted for each cell of a sixtieth", (): void => {
    assert.deepEqual(score(miss(0, 1, 0, 5)), []);
    assert.deepEqual(score(miss(0, 1.5, 0, 3 / 60)), [{ rank: 100, misses: [2, 2, 2] }]);
    // Three cells are touched by a time that is shorter than two.
    assert.deepEqual(score(miss(0, 4, 0.9 / 60, 2.1 / 60)), [{ rank: 100, misses: [4, 4, 4] }]);
    assert.deepEqual(score(miss(0, 4, 1, 1)), [{ rank: 100, misses: [4] }]);
  });

  test("ranges come first, then the ranks, and limits of speed last", (): void => {
    const found = score(limit("speed", 9), miss(1, 2, 1, 1), limit("support", 3), miss(0, 2, 1, 1), limit("most", 2), limit("clearance", 5));
    assert.deepEqual(found.map(({ rank }) => rank), [-Infinity, 100, 200, 300, 1000, Infinity]);
  });

  test("an addition counts nothing", (): void => {
    assert.deepEqual(score(miss(2, 50, 0, 1)), []);
  });

  test("the greatest miss comes first, one without an end before all", (): void => {
    assert.deepEqual(score(miss(0, 3, 1, 1), limit("support", 2), miss(0, Infinity, 2, 2), miss(0, 7, 3, 3))[0], {
      rank: 100, misses: [Infinity, 7, 3],
    });
  });
});

describe("Which of two movements is better", (): void => {
  const isBetter = (one: IMovementScore, other: IMovementScore): void => {
    assert.ok(compareScores(one, other) < 0);
    assert.ok(compareScores(other, one) > 0);
  };

  test("a stronger rank decides against any gain in a weaker one", (): void => {
    isBetter(score(miss(1, 900, 0, 5)), score(miss(0, 2, 1, 1)));
  });

  test("of two alike misses it is better to have mended one", (): void => {
    isBetter(score(miss(0, 5, 1, 1)), score(miss(0, 5, 1, 1), miss(0, 5, 3, 3)));
  });

  test("a miss that nobody can mend hides no other one", (): void => {
    const lasting: IMiss = limit("support", Infinity);
    isBetter(score(lasting, miss(1, 2, 1, 1)), score(lasting, miss(1, 3, 1, 1)));
    assert.equal(compareScores(score(lasting), score(lasting)), 0);
  });
});
