import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { IBreach } from "./IBreach";
import { departureStages } from "./departureStages";
import { groupBreaches } from "./groupBreaches";
import { groupGaps } from "./groupGaps";

const first = Int32Array.of(0, 2);
const interval = { start: 0, end: 2 };
const early: IBreach = {
  a: { body: 0, link: 1 }, b: { body: 1, link: 0 }, interval,
  statement: 2, yields: 0, found: 1, gap: 0.02, least: 0.01,
};
const late: IBreach = { ...early, statement: 3, yields: -1, gap: 0.1, least: -0.04 };
const measured = (gap: IBreach, start: number, end: number): AutoMovieKinematicsClearanceMeasuring.IMeasured => ({
  away: true, yields: gap.yields === -1 ? "both" : "a",
  clearance: { ...gap, answer: "below", interval: { start, end }, worst: (start + end) / 2, missing: null },
});
const stage = ({ statement, gap }: IBreach, until: number): AutoMovieKinematicsClearanceMeasuring.IStage => ({
  until, pairs: [{
    statement, away: true, yields: null,
    pair: { a: 2, b: 1, type: "apart", gap },
  }],
});

test("a correction alone brings the early law below while the later law already fails", () => {
  const seen = { pieces: [], measured: [measured(early, 0, 1)] };
  const now = { pieces: [], measured: [measured(late, 1, 2), { ...measured(early, 0, 1), away: false }] };
  for (const gaps of [[early, late], [late, early]]) {
    const groups = groupBreaches(gaps.map((gap) => ({ ...gap, seen })), now);
    assert.deepEqual(groups.get(seen), [{ ...early, seen }]);
    assert.deepEqual(groups.get(now), [{ ...late, seen }]);
    const stages = departureStages(first, now.measured, [stage(early, 1), stage(late, 2)], new Set([0]), interval, gaps);
    assert.deepEqual(stages.map(({ pairs }) => pairs[0]!.gap), [0.02, (0.1 - 0.04) / 2]);
  }
  assert.equal(groupBreaches([early], now).size, 0);
});

test("a larger retry gap ends at the deciding pose and a blocked end belongs to its own law", () => {
  const stages = departureStages(first, [measured(late, 1.9, 2)], [stage(early, 1), stage(late, 2)],
    new Set([1]), interval, [{ ...early, gap: 0.04, interval: { start: 0.25, end: 0.75 } }]);
  assert.deepEqual(stages.map(({ until, pairs }) => [until, pairs.map(({ gap }) => gap)]), [
    [0.25, [0.02]], [0.75, [0.04]], [1, [0.02]], [2, []],
  ]);
});

test("positive overlaps merge for each yielding body and a point can join adjacent times", () => {
  const a = { ...early, interval: { start: 0, end: 1 } };
  const b = { ...late, interval: { start: 1, end: 2 } };
  assert.deepEqual(groupGaps([a, b]).map((one) => one.body), [0, 0, 1]);
  const join = { ...early, interval: { start: 1, end: 1 } };
  for (const gaps of [[a, b, join], [b, a, join]]) {
    const together = groupGaps(gaps);
    assert.deepEqual(together.map((one) => one.body), [1, 0]);
    assert.deepEqual(together[1]!.interval, interval);
    assert.equal(together[1]!.gaps.length, 3);
  }
});

test.each([1, 32, 64])("each measured clearance is read once for %i distinct laws", (count) => {
  let reads = 0;
  const gaps = Array.from({ length: count }, (_, statement) => ({ ...early, statement }));
  const now = {
    pieces: [],
    measured: gaps.map((gap) => {
      const entry = measured(gap, 0, 1);
      return { ...entry, get clearance() { ++reads; return entry.clearance; } };
    }),
  };
  const group = groupBreaches(gaps, now).get(now)!;
  assert.equal(reads, count);
  assert.deepEqual(group, gaps);
  assert.equal(groupGaps(group)[0]!.gaps.length, count);
});
