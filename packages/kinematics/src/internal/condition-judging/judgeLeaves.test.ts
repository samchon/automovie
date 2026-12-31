import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IMeasurePredicate } from "../motion-measuring/IMeasurePredicate";
import type { IPredicateLeaf } from "../motion-measuring/IPredicateLeaf";
import type { IJudgedLeaf } from "./IJudgedLeaf";
import { judgeLeaves } from "./judgeLeaves";
import { judgeTimes } from "./judgeTimes";

describe("The leaves that a condition asks (judgeLeaves)", (): void => {
  const [a, b, c] = [0, 1, 2].map((statement): IPredicateLeaf => ({ type: "active", statement, holds: true })) as [
    IPredicateLeaf,
    IPredicateLeaf,
    IPredicateLeaf,
  ];

  /** Judge leaves that have one answer all the time, and tell which of them were asked. */
  const judge = (predicate: IMeasurePredicate, answers: readonly boolean[], first: boolean = false) => {
    const asked: number[] = [];
    const leaves: readonly IJudgedLeaf[] = answers.map((answer, number) => {
      const leaf: IJudgedLeaf = judgeTimes([], !answer, "right");
      return { ...leaf, cost: number, ask: (interval) => (asked.push(number), leaf.ask(interval)) };
    });
    const { windows, first: found } = judgeLeaves({ predicate, leaves, interval: { start: 0, end: 1 }, first, time: 0.001 });
    if (first) assert.equal(found, (answers[0] && answers[1]) || answers[2] ? 0 : null);
    return { asked, outcomes: windows.map(({ interval, outcome }) => [interval.start, interval.end, outcome.type]) };
  };

  test("the first and exhaustive searches decide every assignment of a nested disjunction", (): void => {
    const predicate: IMeasurePredicate = { type: "any", of: [{ type: "all", of: [a, b] }, c] };
    for (const left of [false, true])
      for (const right of [false, true])
        for (const other of [false, true])
          for (const first of [false, true]) {
            const { asked, outcomes } = judge(predicate, [left, right, other], first);
            assert.deepEqual(asked, !left ? [0, 2] : right ? [0, 1] : [0, 1, 2]);
            assert.deepEqual(outcomes.map((one) => one[2]), [(left && right) || other ? "met" : "nearest"]);
          }
  });

  test("a false alternative leaves both siblings to decide a missing and a known interval", () => {
    const predicate: IMeasurePredicate = { type: "any", of: [{ type: "all", of: [a, b] }, c] };
    const interval = { start: 0, end: 1 };
    const asked: number[] = [];
    const yes = judgeTimes([], false, "right"), no = judgeTimes([], true, "right");
    const leaves = [yes, yes, no].map((leaf, number): IJudgedLeaf => ({
      ...leaf, cost: [1, 2, 0][number]!,
      ask: (time) => {
        asked.push(number);
        return number !== 0 ? leaf.ask(time) : [
          { ...leaf.enclose(0, 0.5, null), missing: "first half" },
          leaf.enclose(0.5, 1, null),
        ];
      },
    }));
    const { windows } = judgeLeaves({ predicate, interval, leaves, time: 0.001, first: false });
    assert.deepEqual(asked, [2, 0, 1]);
    assert.deepEqual(windows.map(({ interval, outcome }) => [interval.start, interval.end, outcome.type]), [
      [0, 0.5, "untested"], [0.5, 1, "met"],
    ]);
    assert.deepEqual(windows[0]!.outcome, { type: "untested", missing: "first half" });
  });

  test("a decisive first leaf closes a wide alternative in a constant number of tree walks", () => {
    for (const n of [32, 64]) for (const first of [false, true]) {
      const of = Array.from({ length: n }, (_, statement): IPredicateLeaf => ({ type: "active", statement, holds: true }));
      let visits = 0, costs = 0;
      const predicate: IMeasurePredicate = { type: "any", get of() { ++visits; return of; } };
      const asked: number[] = [];
      const yes = judgeTimes([], false, "right");
      const leaves = of.map((_, index): IJudgedLeaf => ({
        ...yes, get cost() { ++costs; return index === n - 1 ? 0 : 1; },
        ask: (time) => { asked.push(index); return yes.ask(time); },
      }));
      const result = judgeLeaves({ predicate, leaves, first, interval: { start: 0, end: 1 }, time: 0.001 });
      assert.equal(result.first, first ? 0 : null);
      assert.deepEqual(result.windows.map(({ outcome }) => outcome.type), ["met"]);
      assert.deepEqual(asked, [n - 1]);
      assert.equal(costs, n);
      assert.ok(visits > 0 && visits <= 20);
    }
  });

  test.each([
    { name: "two that settle it only together are both asked", predicate: { type: "any", of: [{ type: "all", of: [a, b] }, c] }, answers: [true, true, false], asked: [0, 1], outcome: "met" },
    { name: "two that break it only together are both asked", predicate: { type: "all", of: [{ type: "any", of: [a, b] }, c] }, answers: [false, false, true], asked: [0, 1], outcome: "nearest" },
    { name: "the rest of a group with a known answer is not asked", predicate: { type: "any", of: [{ type: "all", of: [a, b] }, c] }, answers: [false, true, true], asked: [0, 2], outcome: "met" },
  ] satisfies readonly { name: string; predicate: IMeasurePredicate; answers: readonly boolean[]; asked: readonly number[]; outcome: string }[])(
    "$name",
    ({ predicate, answers, asked, outcome }): void => {
      assert.deepEqual(judge(predicate, answers), { asked, outcomes: [[0, 1, outcome]] });
    },
  );

  test("matches an independent 3-valued evaluator across all 27 true/false/uncertain assignments of any(all(A,B),C) with cheap C (#8098)", (): void => {
    const predicate: IMeasurePredicate = { type: "any", of: [{ type: "all", of: [a, b] }, c] };
    const interval = { start: 0, end: 1 };
    const yes = judgeTimes([], false, "right");
    const no = judgeTimes([], true, "right");
    const makeLeafFor = (state: boolean | null, cost: number, index: number, asked: number[]): IJudgedLeaf => {
      if (state !== null) {
        const base = state ? yes : no;
        return { ...base, cost, ask: (span) => (asked.push(index), base.ask(span)) };
      }
      const uncertainPart = {
        interval,
        miss: { least: 0, most: Infinity, first: Infinity, last: Infinity },
        reached: 0,
        by: "proof" as const,
        missing: `uncertain-${index}`,
        value: null,
      };
      return {
        measure: index,
        unit: "m",
        tolerance: 1,
        cost,
        follows: false,
        ask: () => (asked.push(index), [uncertainPart]),
        enclose: () => uncertainPart,
      };
    };
    const kleeneAnd = (x: boolean | null, y: boolean | null): boolean | null =>
      x === false || y === false ? false : x === true && y === true ? true : null;
    const kleeneOr = (x: boolean | null, y: boolean | null): boolean | null =>
      x === true || y === true ? true : x === false && y === false ? false : null;

    const states = [false, true, null] as const;
    for (const sa of states) {
      for (const sb of states) {
        for (const sc of states) {
          const expected = kleeneOr(kleeneAnd(sa, sb), sc);
          const expectedType = expected === true ? "met" : expected === false ? "nearest" : "untested";
          const asked: number[] = [];
          // Cheap C (cost 0), then A (cost 1), then B (cost 2).
          const leaves: readonly IJudgedLeaf[] = [
            makeLeafFor(sa, 1, 0, asked),
            makeLeafFor(sb, 2, 1, asked),
            makeLeafFor(sc, 0, 2, asked),
          ];
          const res = judgeLeaves({ predicate, leaves, interval, first: true, time: 0.001 });
          assert.equal(res.windows.length, 1);
          assert.equal(res.windows[0]!.outcome.type, expectedType, `state=[${sa},${sb},${sc}]`);
          assert.equal(res.first, expected === true ? 0 : null, `first for [${sa},${sb},${sc}]`);
          if (sc === true) {
            // Cheap C succeeds -> exactly 1 read suffices regardless of A and B (including uncertain).
            assert.deepEqual(asked, [2], `cheap C=true must read only C for [${sa},${sb},${sc}]`);
          } else if (sc === false && sa === true && sb === true) {
            // C false and A & B true -> both witnesses required.
            assert.deepEqual(asked, [2, 0, 1]);
          } else if (sc === false && sa === false) {
            // Flipping A to false short-circuits B.
            assert.deepEqual(asked, [2, 0]);
          }
        }
      }
    }
  });
});
