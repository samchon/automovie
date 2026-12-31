import type {
  IAutoMovieResolvedStatement,
  IAutoMovieStagingOpponent,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { isTooNear } from "../span-correcting/isTooNear";
import { isUnborne } from "../span-correcting/isUnborne";
import type { IMovementScore } from "./IMovementScore";
import { compareScores } from "./compareScores";
import { scoreMovement } from "./scoreMovement";

type IMiss = AutoMovieKinematicsBaseChecking.IMiss;
type IAnswer = AutoMovieKinematicsBaseChecking.IAnswer;

/** A relation, a goal, an addition and a clearance meeting. */
const STATEMENTS = [
  { rank: 100, address: { path: ["relations", "0"], passes: [] }, statement: { type: "relation" } },
  { rank: 1000, address: { path: ["goals", "0"], passes: [] }, statement: { type: "goal" } },
  { rank: null, address: { path: ["additions", "0"], passes: [] }, statement: { type: "addition" } },
  { rank: 150, address: { path: ["meetings", "0"], passes: [] }, statement: { type: "meeting" } },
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

  test("a distance that was not read is never better than one that was too small", (): void => {
    const opponents: readonly IAutoMovieStagingOpponent[] = [
      { type: "statement", statement: { path: ["meetings", "0"], passes: [] } },
      { type: "limit", body: "a", part: "hinge", field: "clearance", limit: { value: 1, unit: "m" } },
    ];
    const read = (answer: IAnswer, isCounted?: Parameters<typeof scoreMovement>[2]): IMovementScore =>
      scoreMovement({ statements: STATEMENTS }, { answers: { requirements: [], supports: [], clearances: [answer] } }, isCounted);
    const open = (...of: readonly IAutoMovieStagingOpponent[]): IAnswer => ({
      violations: [],
      untested: of.map((one) => ({ of: one, interval: { start: 1, end: 1.05 }, missing: "The distance was not read." })),
    });
    for (const [index, of] of opponents.entries()) {
      const below = read(answerWith(index === 0 ? miss(3, 2) : limit("clearance", 2)));
      const unread = read(open(of));
      const rank = index === 0 ? 150 : 200;
      assert.deepEqual([below, unread], [[{ rank, misses: [2] }], [{ rank, misses: [Infinity, Infinity, Infinity] }]]);
      assert.ok(compareScores(below, unread) < 0);
      assert.ok(compareScores([], unread) < 0);
      // Two pairs of one opponent stay two, and a repair of one of them is seen.
      assert.ok(compareScores(unread, read(open(of, of))) < 0);
      // The kind that a repair is made for sees it as well, and no other kind does.
      assert.deepEqual(read(open(of), (one) => isTooNear({ statements: STATEMENTS }, one)), unread);
      assert.deepEqual(read(open(of), isUnborne), []);
    }
  });

  /** Score rows beside another movement, and count how often the cells of each row are read. */
  const beside = (against: IMovementScore | undefined, ...rows: readonly IMiss[]) => {
    const reads: number[] = rows.map(() => 0);
    const watched = rows.map((row, index): IMiss => ({
      ...row,
      get cells() { ++reads[index]!; return row.cells; },
    }));
    const found = scoreMovement(
      { statements: STATEMENTS }, { answers: { requirements: [answerWith(...watched)], supports: [], clearances: [] } },
      undefined, against,
    );
    return { found, reads };
  };

  test("a movement that already loses reads no cell behind the miss that decides it", (): void => {
    const best = score(miss(0, 3, 2), miss(1, 5));
    for (const count of [32, 64]) {
      const weaker = Array.from({ length: count }, () => miss(1, 2));
      // The second miss of the strongest rank is above the greatest one of the best movement.
      const { found, reads } = beside(best, ...weaker, miss(0, 2), miss(0, 4), miss(0, 9));
      assert.ok(compareScores(found, best) > 0);
      assert.deepEqual(reads, [...weaker.map(() => 0), 1, 1, 0]);
      // Alone the same rows are all read.
      assert.deepEqual(beside(undefined, ...weaker, miss(0, 2), miss(0, 4), miss(0, 9)).reads, Array(count + 3).fill(1));
    }
    // One more of the same misses loses as well, but only the whole rank shows it.
    const more = beside(best, miss(1, 2), miss(0, 3, 2), miss(0, 2));
    assert.deepEqual([more.found, more.reads], [[{ rank: 100, misses: [3, 2, 2] }], [0, 1, 1]]);
  });

  test("a score beside another one is ordered like the whole score, and is whole where it is as good", (): void => {
    const lasting = limit("support", Infinity);
    const movements: readonly (readonly IMiss[])[] = [
      [], [miss(0, 2)], [miss(0, 3)], [miss(0, 3, 2)], [miss(0, 3, 2), miss(1, 5)], [miss(0, 3, 2), miss(1, 4)],
      [miss(0, 3, 2), lasting, miss(1, 4)], [miss(0, 3, 2), lasting, limit("speed", 2)], [lasting, lasting], [lasting],
      [miss(1, 900)], [limit("most", 2)], [limit("most", 1), miss(0, 2)], [limit("speed", 2)], [limit("speed", 9)],
    ];
    for (const one of movements)
      for (const other of movements) {
        const whole = score(...one);
        const best = score(...other);
        const { found } = beside(best, ...one);
        const order = compareScores(whole, best);
        assert.equal(compareScores(found, best), order);
        if (order <= 0) assert.deepEqual(found, whole);
      }
  });

  test("a distance that was not read loses against every one that was, before weaker ranks are read", (): void => {
    let reads: number = 0;
    const weaker: IMiss = { ...miss(1, 2), get cells() { ++reads; return miss(1, 2).cells; } };
    const of: IAutoMovieStagingOpponent = { type: "statement", statement: { path: ["meetings", "0"], passes: [] } };
    const unread: IAnswer = {
      violations: [], untested: [{ of, interval: { start: 1, end: 1.05 }, missing: "The distance was not read." }],
    };
    const answers = { requirements: [answerWith(weaker)], supports: [], clearances: [unread] };
    const best = score(miss(3, 1000));
    assert.ok(compareScores(scoreMovement({ statements: STATEMENTS }, { answers }, undefined, best), best) > 0);
    assert.equal(reads, 0);
    // Beside a movement that lost the same reading the weaker rank decides.
    const lost = scoreMovement({ statements: STATEMENTS }, { answers: { ...answers, requirements: [] } });
    assert.ok(compareScores(scoreMovement({ statements: STATEMENTS }, { answers }, undefined, lost), lost) > 0);
    assert.equal(reads, 1);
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
