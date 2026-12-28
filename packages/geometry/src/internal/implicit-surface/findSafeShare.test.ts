import assert from "node:assert/strict";
import { test } from "vitest";

import { findSafeShare } from "./findSafeShare";

/** Ten halvings, which name the same share wherever a field leaves safety once. */
function halve(excessAt: (share: number) => number): number {
  let low: number = 0;
  let high: number = 1;
  for (let step: number = 0; step < 10; ++step) {
    const middle: number = 0.5 * (low + high);
    if (excessAt(middle) <= 0) low = middle;
    else high = middle;
  }
  return low;
}

const read = (field: (share: number) => number): { share: number; reads: number } => {
  let reads: number = 0;
  const share: number = findSafeShare(
    (at) => (++reads, field(at)),
    field(0),
    field(1),
  );
  return { share, reads };
};

const CROSSINGS: readonly number[] = Array.from({ length: 97 }, (_, k) => (k + 0.37) / 97);

test("finds the safe share of a linear field in three readings, not ten", () => {
  for (const crossing of CROSSINGS) {
    const field = (at: number): number => 0.03 * (at - crossing);
    const { share, reads } = read(field);
    assert.equal(share, halve(field));
    assert.ok(share <= crossing && crossing < share + 1 / 1024);
    assert.ok(reads <= 3, `${reads} readings for a crossing at ${crossing}`);
  }
});

test.each([
  ["steepens", (at: number, crossing: number) => at * at - crossing * crossing],
  ["flattens", (at: number, crossing: number) => Math.sqrt(at) - Math.sqrt(crossing)],
  ["passes from one partner to the next", (at: number, crossing: number) => Math.max(0.1 * (at - crossing), 4 * (at - crossing) - 0.5)],
  ["starts where no field is", (at: number, crossing: number) => (at < crossing ? -Infinity : 0.2 + at)],
  ["jumps", (at: number, crossing: number) => (at < crossing ? -1 : 1e-6)],
  ["clings to the limit", (at: number, crossing: number) => (at < crossing ? -1e-12 : 1)],
] as const)("finds the share that ten halvings find where a field %s", (_, shape) => {
  let all: number = 0;
  for (const crossing of CROSSINGS) {
    const field = (at: number): number => shape(at, crossing);
    const { share, reads } = read(field);
    assert.equal(share, halve(field), `${crossing}`);
    assert.ok(reads <= 12, `${reads} readings`);
    all += reads;
  }
  assert.ok(all <= 12 * CROSSINGS.length);
});

test("reads a curved field less often than halving does", () => {
  let all: number = 0;
  for (const crossing of CROSSINGS) all += read((at) => at * at + at - crossing * (1 + crossing)).reads;
  assert.ok(all < 6 * CROSSINGS.length, `${all} readings for ${CROSSINGS.length} crossings`);
});

test("leaves a start that rests on the limit after one reading, and keeps the safe side of several crossings", () => {
  assert.deepEqual(read((at) => at), { share: 0, reads: 1 });
  // Safe, unsafe, safe and unsafe again: any answer is safe and stands before an unsafe one.
  const waves = (at: number): number => Math.sin(10 * at - 0.5);
  const { share } = read(waves);
  assert.ok(waves(share) <= 0 && waves(share + 1 / 1024) > 0, `${share}`);
});
