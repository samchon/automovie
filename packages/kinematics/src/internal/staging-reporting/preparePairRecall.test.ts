import type { IAutoMovieResolvedClearance } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IPairLaw } from "./IPairLaw";
import type { ISolidUnit } from "./ISolidUnit";
import { listedGap } from "./listedGap";
import { preparePairRecall } from "./preparePairRecall";

const law = (more: Partial<IPairLaw> = {}): IPairLaw => ({
  type: "clear",
  isFirstInside: false,
  gap: 0.1,
  slack: 0.01,
  statement: -1,
  away: true,
  yields: null,
  ...more,
});
const unit = (body: number, link: number): ISolidUnit => ({
  body,
  link,
  numbers: [0],
  solids: [],
});

describe("What the last check has read of a pair", (): void => {
  const measured = (
    answer: IAutoMovieResolvedClearance["answer"],
    interval: IAutoMovieResolvedClearance["interval"],
    least: number | null,
    more: Partial<IAutoMovieResolvedClearance> = {},
  ) => ({
    away: true,
    yields: null,
    clearance: {
      a: { body: 0, link: 2 },
      b: { body: 1, link: 3 },
      statement: -1,
      gap: 0.1,
      worst: least === null ? null : interval.start,
      missing: null,
      answer,
      interval,
      least,
      ...more,
    },
  });
  const [one, other]: readonly [ISolidUnit, ISolidUnit] = [unit(0, 2), unit(1, 3)];
  const whole = { start: 0, end: 4 };

  test("a clear reading covers only its own time and whole links", () => {
    const left = measured("clear", { start: 0, end: 2 }, 0.2);
    const right = measured("clear", { start: 2, end: 4 }, 0.3);
    const early = preparePairRecall([left]);
    assert.equal(early(law(), one, other, whole), null);
    assert.equal(early(law(), one, other, right.clearance.interval), null);
    const both = preparePairRecall([left, right]);
    assert.deepEqual(both(law(), other, one, whole), []);
    assert.equal(both(law(), { ...one, split: true }, other, whole), null);
    assert.equal(both(law(), one, { ...other, split: true }, whole), null);
  });

  test("reading one gap does not revisit every law of the links", () => {
    for (const count of [1, 32, 64]) {
      let reads = 0;
      const entries = Array.from({ length: count }, (_, index) => {
        const entry = measured("below", whole, -0.25, { gap: index / count });
        return { ...entry, get clearance() { ++reads; return entry.clearance; } };
      });
      const recall = preparePairRecall(entries);
      assert.equal(reads, count);
      for (let i = 0; i < count; ++i) {
        const found = recall(law({ gap: i / count }), one, other, whole);
        assert.equal(found?.length, 1);
        const outcome = found![0]!.outcome;
        assert.ok(outcome.type === "nearest");
        assert.equal(outcome.remains.value, i / count + 0.25);
      }
      assert.equal(reads, 2 * count);
    }
  });

  test("a miss is told within the time that is asked, whichever link stands first", (): void => {
    const miss = measured("below", { start: 1, end: 3 }, 0.04);
    const tail = measured("clear", { start: 3, end: 4 }, 0.2);
    const inside = measured("below", miss.clearance.interval, 0.04, { worst: 2 });
    const unknown = measured("untested", miss.clearance.interval, null);
    const recall = preparePairRecall([inside, tail]);
    for (const [a, b] of [[one, other], [other, one]] as const) {
      const query = { start: 2, end: 4 };
      // Neither an uncovered tail nor a minimum at 1 can be reported as a minimum at 2.
      for (const readings of [[miss], [miss, tail], [inside], [unknown]])
        assert.equal(preparePairRecall(readings)(law(), a, b, query), null);
      assert.equal(preparePairRecall([unknown, tail])(law(), a, b, query)?.length, 1);
      const [found, ...more] = recall(law(), a, b, { start: 2, end: 4 })!;
      assert.equal(more.length, 0);
      assert.deepEqual([found!.interval, found!.least, found!.worst], [{ start: 2, end: 3 }, 0.04, 2]);
      const { outcome } = found!;
      assert.ok(outcome.type === "nearest" && Math.abs(outcome.remains.value - 0.06) < 1e-12);
    }
  });

  test("a pair that kept its law says nothing, and one that could not be tested says why", (): void => {
    assert.deepEqual(preparePairRecall([measured("clear", whole, 0.2)])(law(), one, other, whole), []);
    const [found] = preparePairRecall([measured("untested", whole, null, { missing: "a solid" })])(law(), one, other, whole)!;
    assert.deepEqual(found!.outcome, { type: "untested", missing: "a solid" });
  });

  test("another pair, another gap and another statement are no answer", (): void => {
    const recall = preparePairRecall([measured("clear", whole, 0.2)]);
    assert.equal(recall(law(), one, unit(1, 4), whole), null);
    assert.equal(recall(law({ gap: 0.2 }), one, other, whole), null);
    assert.equal(recall(law({ statement: 5 }), one, other, whole), null);
  });
});

describe("The distance below which a pair is told", (): void => {
  test("only a stated touch is told unasked, and what came near when it is asked for", (): void => {
    assert.deepEqual([false, true].map((near) => listedGap(law(), near)), [0.1, 0.2]);
    const touch = law({ type: "solid", gap: -0.03 });
    assert.deepEqual([false, true].map((near) => listedGap(touch, near)), [-0.03, 0.02]);
    assert.deepEqual([false, true].map((near) => listedGap({ ...touch, statement: 4 }, near)), [0.02, 0.02]);
  });
});
