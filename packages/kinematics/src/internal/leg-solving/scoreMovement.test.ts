import type {
  IAutoMovieResolvedStatement,
  IAutoMovieStagingOpponent,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IMovementScore } from "./IMovementScore";
import { compareScores } from "./compareScores";
import { scoreMovement } from "./scoreMovement";

type IMiss = AutoMovieKinematicsBaseChecking.IMiss;
type IAnswer = AutoMovieKinematicsBaseChecking.IAnswer;

/** A relation, a goal and an addition. */
const STATEMENTS = [
  { rank: 100, statement: { type: "relation" } },
  { rank: 1000, statement: { type: "goal" } },
  { rank: null, statement: { type: "addition" } },
] as unknown as readonly IAutoMovieResolvedStatement[];

const answerWith = (...violations: readonly IMiss[]): IAnswer => ({ violations, untested: [] });
const score = (...misses: readonly IMiss[]): IMovementScore =>
  scoreMovement({ statements: STATEMENTS }, { answers: { requirements: [answerWith(...misses)], supports: [], clearances: [] } });

/** What a statement misses in cells of time that follow each other from second 1 on, as counts of tolerances. */
const miss = (statement: number, ...weights: readonly number[]): IMiss => ({
  of: { type: "statement", statement: { path: ["goals", "0"], passes: [] } },
  statement,
  bodies: Int32Array.of(0),
  interval: { start: 1, end: 1 + (weights.length - 1) / 60 },
  worst: 1,
  remains: { value: Math.max(...weights), unit: "m" },
  weight: Math.max(...weights),
  cells: { first: 60, weights: Float64Array.from(weights) },
  reads: [],
});

const limit = (field: string, weight: number): IMiss => {
  const of: IAutoMovieStagingOpponent = { type: "limit", body: "a", part: "hinge", field, limit: { value: 1, unit: "m" } };
  return { ...miss(-1, weight), of };
};

describe("What a movement misses, as whole numbers", (): void => {
  test("one tolerance is nothing, and more is counted for each cell by itself", (): void => {
    assert.deepEqual(score(miss(0, 1, 1, 0.5)), []);
    assert.deepEqual(score(miss(0, 1.5, 1.5, 1.5)), [{ rank: 100, misses: [2, 2, 2] }]);
    // A long miss that is great in one place alone is no great one everywhere.
    assert.deepEqual(score(miss(0, 1.2, 9, 1, 2)), [{ rank: 100, misses: [9, 2, 2] }]);
  });

  test("the score reads each counted row once, skipping additions and excluded misses", (): void => {
    for (const count of [32, 64]) {
      const visits = new Int32Array(count);
      const rows = Array.from({ length: count }, (_, index) => {
        const row = miss(index % 4 === 0 ? 2 : 0, 1, 1.01, 2, -0);
        return {
          ...row,
          get cells() {
            visits[index]!++;
            return row.cells;
          },
        };
      });
      const found = scoreMovement({ statements: STATEMENTS }, {
        answers: { requirements: [{ violations: rows, untested: [] }], supports: [], clearances: [] },
      }, (row) => row !== rows[1]);
      assert.deepEqual(found, [{ rank: 100, misses: Array<number>(2 * (3 * count / 4 - 1)).fill(2) }]);
      assert.deepEqual([...visits], rows.map((_, i) => i % 4 === 0 || i === 1 ? 0 : 1));
    }
  });

  test("ranges come first, then the ranks, and limits of speed last", (): void => {
    const found = score(limit("speed", 9), miss(1, 2), limit("support", 3), miss(0, 2), limit("most", 2), limit("clearance", 5));
    assert.deepEqual(found.map(({ rank }) => rank), [-Infinity, 100, 200, 300, 1000, Infinity]);
  });

  test("the balance and the distances count like everything else", (): void => {
    const found = scoreMovement(
      { statements: STATEMENTS },
      { answers: { requirements: [], supports: [answerWith(limit("support", 3))], clearances: [answerWith(limit("clearance", 5))] } },
    );
    assert.deepEqual(found, [{ rank: 200, misses: [5] }, { rank: 300, misses: [3] }]);
  });

  test("an addition counts nothing", (): void => {
    assert.deepEqual(score(miss(2, 50, 50)), []);
  });

  test("the greatest miss comes first, one without an end before all", (): void => {
    assert.deepEqual(score(miss(0, 3), limit("support", 2), miss(0, Infinity), miss(0, 7))[0], {
      rank: 100, misses: [Infinity, 7, 3],
    });
  });
});

describe("Which of two movements is better", (): void => {
  const isBetter = (one: IMovementScore, other: IMovementScore): void => {
    assert.ok(compareScores(one, other) < 0);
    assert.ok(compareScores(other, one) > 0);
  };

  test("the score reads each matching rank once and stops at the first difference", (): void => {
    for (const count of [32, 64]) {
      const statements = Array.from({ length: count }, (_, rank) => ({ ...STATEMENTS[0]!, rank: count - rank }));
      const visits = new Int32Array(count);
      const observed = (strongest: number): IMovementScore => {
        const rows = statements.map(({ rank }, index) => miss(index, rank === 1 ? strongest : 2));
        const result = scoreMovement({ statements }, {
          answers: { requirements: [answerWith(...rows)], supports: [], clearances: [] },
        });
        assert.equal(result.length, count);
        return result.map(({ rank, misses }, index) => ({
          get rank() { ++visits[index]!; return rank; },
          misses,
        }));
      };
      const same = observed(2);
      assert.equal(compareScores(same, observed(2)), 0);
      assert.deepEqual(visits, new Int32Array(count).fill(2));
      visits.fill(0);
      assert.equal(compareScores(same, observed(3)), -1);
      assert.deepEqual([...visits], [2, ...Array<number>(count - 1).fill(0)]);
    }
  });

  test("the score reads jumps ahead of contact and puts speed behind support", (): void => {
    isBetter(score(miss(0, 100)), score(limit("jump", 3.9)));
    isBetter(score(limit("speed", 3.9)), score(miss(0, 100)));
    isBetter(score(miss(0, 1.2), limit("support", 500)), score(miss(0, 4.8)));
    isBetter(score(limit("acceleration", 12)), score(limit("support", 2)));
    isBetter(score(limit("most", Infinity)), score(limit("most", Infinity), limit("speed", Infinity)));
  });

  test("a stronger rank decides against any gain in a weaker one", (): void => {
    isBetter(score(miss(1, 900, 900, 900)), score(miss(0, 2)));
  });

  test("of two alike misses it is better to have mended one", (): void => {
    isBetter(score(miss(0, 5)), score(miss(0, 5), miss(0, 5)));
  });

  test("a miss that nobody can mend hides no other one", (): void => {
    const lasting: IMiss = limit("support", Infinity);
    isBetter(score(lasting, miss(1, 2)), score(lasting, miss(1, 3)));
    assert.equal(compareScores(score(lasting), score(lasting)), 0);
  });
});
