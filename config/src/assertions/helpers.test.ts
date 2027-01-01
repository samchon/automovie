import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { namedFacts } from "./namedFacts.ts";
import { nclose } from "./nclose.ts";
import { nrows } from "./nrows.ts";
import { observeWork } from "./observeWork.ts";
import { qclose } from "./qclose.ts";
import { readEveryOrder } from "./readEveryOrder.ts";
import { throwsError } from "./throwsError.ts";
import { ulps } from "./ulps.ts";
import { vclose } from "./vclose.ts";

describe("numeric comparison helpers", (): void => {
  test("nclose compares with a finite non-negative absolute tolerance", (): void => {
    assert.equal(nclose(1, 1, 0), true);
    assert.equal(nclose(1, 1 + Number.EPSILON, 0), false);
    const delta = 2 ** -30;
    assert.equal(nclose(1, 1 + delta, delta), true);
    assert.equal(nclose(1, 1 + 2 * delta, delta), false);
    for (const eps of [-1, NaN, Infinity]) assert.equal(nclose(1, 1, eps), false, String(eps));
    assert.equal(nclose(NaN, NaN, 0), false);
    assert.equal(nclose(Infinity, Infinity, 0), false);
  });

  test("vclose compares every component with the same tolerance", (): void => {
    const expected = { x: 1, y: 2, z: 3 };
    assert.equal(vclose({ ...expected }, expected, 0), true);
    const delta = 2 ** -20;
    for (const key of ["x", "y", "z"] as const) {
      const moved = { ...expected, [key]: expected[key] + delta };
      assert.equal(vclose(moved, expected, delta), true, key);
      assert.equal(vclose(moved, expected, delta / 2), false, key);
    }
    assert.equal(vclose({ x: NaN, y: 2, z: 3 }, expected, 1), false);
    assert.equal(vclose(expected, expected, -1), false);
  });

  test("qclose compares rotations by angle and treats a quaternion and its negative alike", (): void => {
    const identity = { x: 0, y: 0, z: 0, w: 1 };
    assert.equal(qclose(identity, identity, 0), true);
    assert.equal(qclose(identity, { x: 0, y: 0, z: 0, w: -1 }, 0), true);
    const half = Math.SQRT1_2;
    const quarter = { x: 0, y: half, z: 0, w: half };
    assert.equal(qclose(quarter, identity, Math.PI / 2), true);
    assert.equal(qclose(quarter, identity, Math.PI / 2 - 1e-9), false);
    assert.equal(qclose({ x: 0, y: 0, z: 0, w: 2 }, identity, Math.PI), false);
    assert.equal(qclose(identity, identity, -1), false);
  });

  test("nrows requires equal row and length counts and finite non-negative tolerance", (): void => {
    const rows = [[1, 2], [3, 4]];
    assert.equal(nrows(rows, rows, 0), true);
    assert.equal(nrows(rows, [[1, 2]], 0), false);
    assert.equal(nrows(rows, [[1], [3, 4]], 0), false);
    assert.equal(nrows([[1, NaN]], [[1, NaN]], 0), false);
    assert.equal(nrows(rows, rows, -1), false);
    assert.equal(nrows(rows, rows, NaN), false);
  });

  test("ulps scales the last-place spacing by the rounding count and format", (): void => {
    assert.equal(ulps(1, 1), Number.EPSILON);
    assert.equal(ulps(1, 2), 2 * Number.EPSILON);
    assert.equal(ulps(1, 1, "single"), 2 ** -23);
    assert.equal(ulps(0, 1), Number.MIN_VALUE);
    assert.ok(Number.isNaN(ulps(Infinity, 1)));
  });

  test("throwsError observes only synchronous Error throws with every message fragment", (): void => {
    assert.equal(throwsError(() => { throw new Error("bad shape 7"); }, ["bad", "shape 7"]), true);
    assert.equal(throwsError(() => { throw new Error("bad shape 7"); }, ["missing"]), false);
    assert.equal(throwsError(() => undefined, "bad"), false);
    assert.equal(throwsError(() => Promise.resolve(), "bad"), false);
    const suspended: Generator<number, void, unknown> =
      (function* (): Generator<number, void, unknown> { yield 1; })();
    suspended.next();
    assert.equal(throwsError(() => suspended.throw("bad"), "bad"), false);
  });
});

describe("named fact and work helpers", (): void => {
  test("namedFacts stops at the first false fact without reading later facts", (): void => {
    let reads = 0;
    const output = namedFacts([
      ["first", (): boolean => { ++reads; return true; }],
      ["second", (): boolean => { ++reads; return false; }],
      ["third", (): boolean => { ++reads; return true; }],
    ]);
    assert.deepEqual(output, { first: true, second: false });
    assert.equal(reads, 2);
    assert.deepEqual(namedFacts([["only", (): boolean => true]]), { only: true });
  });

  test("observeWork keeps answers equal, releases reservations and stops at every charge", (): void => {
    const runs: { attempted: string[]; stoppedAt: number | null }[] = [];
    const observed = observeWork((work) => {
      const observer = work;
      const run: { attempted: string[]; stoppedAt: number | null } | undefined =
        observer === undefined ? undefined : { attempted: [], stoppedAt: null };
      if (run !== undefined) runs.push(run);
      let position = 0;
      const charge = (resource: "operations" | "traversed", count?: number): void => {
        ++position;
        run?.attempted.push(resource);
        try {
          if (observer !== undefined) observer.debit(resource, count);
        } catch (error) {
          if (run !== undefined) run.stoppedAt = position;
          throw error;
        }
      };
      const reserve = (bytes: number): (() => void) | undefined => {
        ++position;
        run?.attempted.push("reserve");
        try {
          return observer?.reserve(bytes);
        } catch (error) {
          if (run !== undefined) run.stoppedAt = position;
          throw error;
        }
      };
      charge("operations", 2);
      const release = reserve(100);
      try {
        charge("traversed");
        charge("traversed");
      } finally {
        release?.();
      }
      return 42;
    });
    assert.deepEqual([observed.plain, observed.observed, observed.after], [42, 42, 42]);
    assert.deepEqual(observed.charged, { operations: 2, traversed: 2 });
    assert.equal(observed.live, 0);
    assert.equal(observed.peak, 100);
    assert.deepEqual(observed.stops, [[true, 0], [true, 0], [true, 0]]);
    assert.deepEqual(runs.map(({ attempted }) => attempted), [
      ["operations", "reserve", "traversed", "traversed"],
      ["operations"],
      ["operations", "reserve"],
      ["operations", "reserve", "traversed", "traversed"],
    ]);
    assert.deepEqual(runs.map(({ stoppedAt }) => stoppedAt), [null, 1, 2, 4]);
    assert.throws(() => observeWork(() => 1), RangeError);
  });

  test("readEveryOrder compares every order and twice-repeated answer against fresh reads", (): void => {
    for (const size of [1, 8, 16]) {
      const questions = Array.from({ length: size }, (_, i) => i + 1);
      let preparations = 0;
      const sequences: number[][] = [];
      const stateless = readEveryOrder(() => {
        ++preparations;
        const asked: number[] = [];
        sequences.push(asked);
        return (question: number): number => {
          asked.push(question);
          return question * 2;
        };
      }, questions);
      assert.equal(preparations, size + 4);
      assert.deepEqual(sequences.slice(0, size), questions.map((question) => [question]));
      const repeated = (order: readonly number[]): number[] =>
        order.flatMap((at) => [questions[at]!, questions[at]!]);
      const forward = repeated(questions.map((_, at) => at));
      const reversed = questions.map((_, at) => at).reverse();
      const backward = repeated(reversed);
      const endsOrder = questions.map((_, at) => at % 2 === 0 ? at / 2 : size - (at + 1) / 2);
      const ends = repeated(endsOrder);
      assert.deepEqual(sequences[size], forward);
      assert.deepEqual(sequences[size + 1], backward);
      assert.deepEqual(sequences[size + 3], ends);
      const drawn = sequences[size + 2]!;
      const recordedDrawn: Record<number, number[]> = {
        1: [1, 1],
        8: [5, 5, 7, 7, 8, 8, 1, 1, 6, 6, 4, 4, 3, 3, 2, 2],
        16: [9, 9, 13, 13, 16, 16, 7, 7, 3, 3, 2, 2, 11, 11, 12, 12,
          15, 15, 14, 14, 5, 5, 1, 1, 10, 10, 8, 8, 6, 6, 4, 4],
      };
      assert.deepEqual(drawn, recordedDrawn[size]);
      assert.deepEqual([...drawn].sort((a, b) => a - b), [...forward].sort((a, b) => a - b));
      assert.deepEqual(Object.keys(stateless.kept).sort(), ["backward", "drawn", "ends", "forward"]);
      assert.deepEqual(stateless.kept, stateless.fresh);
      for (const order of Object.values(stateless.kept))
        for (const answers of order) {
          assert.equal(answers.length, 2);
          assert.equal(answers[0], answers[1]);
        }
      if (size > 1) {
        assert.notDeepEqual(drawn, forward);
        assert.notDeepEqual(drawn, backward);
        assert.notDeepEqual(drawn, ends);
      }
    }
    const stateful = readEveryOrder(
      () => {
        const seen: number[] = [];
        return (question: number): number[] => {
          seen.push(question);
          return [...seen];
        };
      },
      [1, 2],
    );
    assert.notDeepEqual(stateful.kept, stateful.fresh);
    assert.throws(() => readEveryOrder(() => (question: number): number => question, []), RangeError);
  });
});
