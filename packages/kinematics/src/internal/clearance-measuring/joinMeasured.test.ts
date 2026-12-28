import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMeasured } from "./IMeasured";
import type { IPairBreach } from "./IPairBreach";
import { joinMeasured } from "./joinMeasured";

/** A breach of one pair, by its ends, whether they are breaches themselves, and its deepest place. */
function breach(
  [start, startsBelow]: readonly [number, boolean],
  [end, endsBelow]: readonly [number, boolean],
  worst: number,
  least: number,
): IMeasured {
  const found: IPairBreach = { interval: { start, end }, startsBelow, endsBelow, worst, least };
  return {
    away: false, yields: null,
    clearance: { ...found, a: { body: 0, link: 0 }, b: { body: 1, link: 0 }, statement: 13, gap: 0, answer: "below", missing: null },
  };
}

function rows(list: readonly IMeasured[]): (number | null)[][] {
  return list.map(({ clearance: { interval, worst, least } }) => [interval.start, interval.end, worst, least]);
}

test("matching worst seconds on both sides of a cut do not say whether it separates the breaches", (): void => {
  const measure = (goesOn: boolean): readonly IMeasured[] => [
    breach([0, true], [0.5, goesOn], 0, -0.02),
    breach([0.5, goesOn], [1, true], 1, -0.05),
  ];
  const [one, two] = [measure(true), measure(false)];
  assert.deepEqual(rows(one), rows(two));
  for (const reverse of [false, true]) {
    assert.deepEqual(rows(joinMeasured(reverse ? [...one].reverse() : one)), [[0, 1, 1, -0.05]]);
    assert.deepEqual(rows(joinMeasured(reverse ? [...two].reverse() : two)), rows(two));
  }
});

test("a breach at one side of a cut alone does not go on over it", (): void => {
  // The place jumps at the cut, so only one of its two poses is too near.
  for (const [left, right] of [[true, false], [false, true]] as const) {
    const parts = [breach([0, false], [0.5, left], 0.25, -0.03), breach([0.5, right], [1, false], 0.75, -0.04)];
    assert.deepEqual(rows(joinMeasured(parts)), rows(parts));
  }
});

test("C8: joinMeasured distinguishes null missing from empty string and -0 from +0 without JSON serialization", (): void => {
  const base = breach([0, true], [0.5, true], 0.25, -0.02);
  const nullMissing: IMeasured = { ...base, clearance: { ...base.clearance, answer: "untested", missing: null } };
  const emptyMissing: IMeasured = { ...base, clearance: { ...base.clearance, interval: { start: 0.5, end: 1 }, answer: "untested", missing: "" } };
  const negZero: IMeasured = { ...base, clearance: { ...base.clearance, gap: -0 } };
  const posZero: IMeasured = { ...base, clearance: { ...base.clearance, interval: { start: 0.5, end: 1 }, gap: 0 } };
  assert.equal(joinMeasured([nullMissing, emptyMissing]).length, 2);
  assert.equal(joinMeasured([negZero, posZero]).length, 2);
});
