import type { IAutoMovieResolvedClearance } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { joinMeasured } from "../clearance-measuring/joinMeasured";
import type { IPairLaw } from "./IPairLaw";
import type { ISolidUnit } from "./ISolidUnit";
import { listedGap } from "./listedGap";
import * as preparePairRecallModule from "./preparePairRecall";

const resolution: number = 0.001;
const preparePairRecall = (entries: Parameters<typeof preparePairRecallModule.preparePairRecall>[0]): ReturnType<typeof preparePairRecallModule.preparePairRecall> =>
  preparePairRecallModule.preparePairRecall(entries, resolution);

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
    proof: {
      type: "clear" as const, isFirstInside: false, slack: 0.01, resolution,
      a: [0], b: [0], domain: interval, count: 1, index: 0,
    },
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

  test("one omitted solid or a different admission rule leaves a fresh question", (): void => {
    const clear = measured("clear", whole, 0.25);
    const recall = preparePairRecall([clear]);
    const extra = { ...one, numbers: [0, 1] };
    assert.equal(recall(law(), extra, other, whole), null);
    assert.equal(recall(law(), other, extra, whole), null);
    assert.equal(recall(law({ type: "solid" }), one, other, whole), null);
    assert.equal(recall(law({ slack: 0.005 }), one, other, whole), null);
    assert.equal(preparePairRecallModule.preparePairRecall([clear], resolution / 2)(law(), one, other, whole), null);
    const { proof: _proof, ...unproven } = clear;
    assert.equal(preparePairRecall([unproven])(law(), one, other, whole), null);
    const inside = preparePairRecall([{
      ...clear, proof: { ...clear.proof, type: "inside", isFirstInside: true },
    }]);
    const first = law({ type: "inside", isFirstInside: true });
    assert.deepEqual(inside(first, one, other, whole), []);
    assert.equal(inside(first, other, one, whole), null);
    assert.deepEqual(inside(law({ type: "inside" }), other, one, whole), []);
    assert.deepEqual(recall(law(), one, other, whole), []);
  });

  test("a point gap between intervals cannot be bridged by clear neighbours", (): void => {
    const left = measured("clear", { start: 0, end: 2 }, 0.25);
    const right = measured("clear", { start: 2, end: 4 }, 0.25);
    const point = { start: 2, end: 2 };
    const missing = measured("untested", point, null, { missing: "a pose" });
    const recall = preparePairRecall([left, missing, right]);
    assert.equal(recall(law(), one, other, whole), null);
    assert.equal(recall(law(), one, other, point), null);
    assert.equal(preparePairRecall([left])(law(), one, other, { start: 3, end: 3 }), null);
    assert.deepEqual(preparePairRecall([left, right])(law(), one, other, whole), []);
  });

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

  test("successive intervals of one law visit only their own clearance", () => {
    for (const count of [32, 64]) {
      let reads = 0;
      let starts = 0;
      let ends = 0;
      const entries = Array.from({ length: count }, (_, start) => {
        const interval = { start, end: start + 1 };
        const entry = measured("below", interval, -start, { worst: start + 0.5 });
        entry.proof.domain = {
          get start() { ++starts; return start; },
          get end() { ++ends; return start + 1; },
        };
        return { ...entry, get clearance() { ++reads; return entry.clearance; } };
      });
      const recall = preparePairRecall(entries);
      assert.equal(reads, count);
      assert.ok(starts <= 3 * count);
      starts = 0;
      assert.ok(ends <= 3 * count);
      ends = 0;
      for (let start = count - 1; start >= 0; --start) {
        const interval = { start, end: start + 1 };
        const found = recall(law(), one, other, interval);
        assert.deepEqual(found, [{
          interval, least: -start, worst: start + 0.5,
          outcome: { type: "nearest", remains: { value: 0.1 + start, unit: "m" }, against: [] },
        }]);
      }
      assert.equal(reads, 2 * count);
      assert.ok(starts <= 5 * count, String(starts));
      starts = 0;
      assert.ok(ends <= count * (Math.log2(count) + 4), String(ends));
      ends = 0;
      assert.equal(recall(law(), one, other, { start: count, end: count + 1 }), null);
      assert.equal(starts, 0);
      assert.ok(ends <= Math.log2(count) + 1);
      ends = 0;
      assert.equal(reads, 2 * count);
      const all = recall(law(), one, other, { start: 0, end: count });
      assert.deepEqual(all?.map(({ worst }) => worst), entries.map((_, index) => index + 0.5));
      assert.equal(reads, 3 * count);
      assert.ok(starts <= 4 * count);
      assert.ok(ends <= 3 * count + Math.log2(count) + 1);
    }
  });

  test("a miss is told within the time that is asked, whichever link stands first", (): void => {
    const miss = measured("below", { start: 1, end: 3 }, 0.04);
    const tail = measured("clear", { start: 3, end: 4 }, 0.2);
    const inside = measured("below", miss.clearance.interval, 0.04, { worst: 2 });
    const unknown = measured("untested", miss.clearance.interval, null);
    const absent = {
      ...unknown, proof: { ...unknown.proof, absent: ["first placement", "second placement"] as const },
    };
    const recall = preparePairRecall([inside, tail]);
    for (const [a, b] of [[one, other], [other, one]] as const) {
      const query = { start: 2, end: 4 };
      // Neither an uncovered tail nor a minimum at 1 can be reported as a minimum at 2.
      for (const readings of [[miss], [miss, tail], [inside], [unknown]])
        assert.equal(preparePairRecall(readings)(law(), a, b, query), null);
      assert.equal(preparePairRecall([unknown, tail])(law(), a, b, query), null);
      const missing = preparePairRecall([absent, tail])(law(), a, b, query);
      assert.equal(missing?.length, 1);
      assert.deepEqual(missing![0]!.interval, { start: 2, end: 3 });
      assert.deepEqual(missing![0]!.outcome, {
        type: "untested", missing: a === one ? "first placement" : "second placement",
      });
      const [found, ...more] = recall(law(), a, b, { start: 2, end: 4 })!;
      assert.equal(more.length, 0);
      assert.deepEqual([found!.interval, found!.least, found!.worst], [{ start: 2, end: 3 }, 0.04, 2]);
      const { outcome } = found!;
      assert.ok(outcome.type === "nearest" && Math.abs(outcome.remains.value - 0.06) < 1e-12);
    }
  });

  test("a pair that kept its law says nothing, and one that could not be tested says why", (): void => {
    assert.deepEqual(preparePairRecall([measured("clear", whole, 0.2)])(law(), one, other, whole), []);
    const missing = measured("untested", whole, null, { missing: "a solid" });
    const [found] = preparePairRecall([{
      ...missing, proof: { ...missing.proof, absent: ["a solid", null] },
    }])(law(), one, other, whole)!;
    assert.deepEqual(found!.outcome, { type: "untested", missing: "a solid" });
  });

  test("a shared pose budget cannot be clipped or split across searches", (): void => {
    const search = { size: 1, paths: [] };
    const together = (rows: readonly ReturnType<typeof measured>[], separate = false, size = 1) => {
      const shared = { ...search, size };
      return preparePairRecall(Object.assign([...rows], {
        searches: new Map(rows.map(({ proof }) => [proof, { search: separate ? { ...shared } : shared, pair: 0 }])),
      }));
    };
    const early = { start: 0, end: 2 };
    const late = { start: 2, end: 4 };
    const spent = measured("untested", whole, null, { missing: "pose budget exhausted" });
    const breach = measured("below", whole, -0.25, { worst: 2 });
    for (const row of [spent, breach]) {
      const full = { ...row, proof: { ...row.proof, budgeted: true as const } };
      const kept = together([full]);
      assert.equal(preparePairRecall([full])(law(), one, other, whole), null);
      assert.equal(kept(law(), one, other, whole)?.length, 1);
      assert.equal(kept(law(), one, other, early), null);
      assert.equal(kept(law(), one, other, late), null);
      assert.equal(kept(law(), other, one, whole), null);
      assert.equal(together([full], false, 2)(law(), one, other, whole), null);
    }
    const first = { ...breach, clearance: { ...breach.clearance, interval: early, worst: 1 },
      proof: { ...breach.proof, budgeted: true as const, count: 2 } };
    const last = { ...spent, clearance: { ...spent.clearance, interval: late },
      proof: { ...spent.proof, budgeted: true as const, count: 2, index: 1 } };
    const all = together([last, first])(law(), one, other, whole);
    assert.deepEqual(all?.map(({ outcome }) => outcome.type), ["nearest", "untested"]);
    assert.equal(together([first, last], true)(law(), one, other, whole), null);
  });

  test("a minimum at the discarded right edge cannot witness a shorter search", (): void => {
    const bracket = measured("below", whole, 0.025, { worst: 2 });
    const kept = preparePairRecall([bracket]);
    for (const [a, b] of [[one, other], [other, one]] as const) {
      assert.equal(kept(law(), a, b, { start: 0, end: 2 }), null);
      assert.equal(kept(law(), a, b, { start: 2.5, end: 4 }), null);
      const found = kept(law(), a, b, { start: 1, end: 3 });
      assert.deepEqual(found?.map(({ interval, worst }) => [interval, worst]), [[{ start: 1, end: 3 }, 2]]);
      assert.deepEqual(kept(law(), a, b, whole)?.map(({ interval, worst }) => [interval, worst]), [[whole, 2]]);
    }
  });

  test("signed zero gaps remain distinct even in the same link bucket", (): void => {
    const negative = measured("below", whole, -0.25, { gap: -0 });
    const positive = measured("clear", whole, 0.25, { gap: 0 });
    const paired = joinMeasured([positive, measured("clear", whole, 0.25, { gap: -0 })]);
    assert.deepEqual(paired.map(({ clearance }) => clearance.gap), [0, -0]);
    for (const entries of [[negative, positive], [positive, negative]]) {
      const recall = preparePairRecall(entries);
      assert.deepEqual(recall(law({ gap: 0 }), one, other, whole), []);
      const [reading] = recall(law({ gap: -0 }), one, other, whole)!;
      assert.equal(reading?.least, -0.25);
      assert.equal(reading?.worst, 0);
    }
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
