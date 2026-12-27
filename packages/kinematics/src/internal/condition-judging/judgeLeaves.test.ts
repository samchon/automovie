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
});
