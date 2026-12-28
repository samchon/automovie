import assert from "node:assert/strict";
import { test } from "vitest";

import { listYields } from "./listYields";

const [WEIGHTS, FREE] = [Float64Array.of(1, 1, 1), Uint8Array.of(1, 1, 1)];

/** A leg that is stretched out: hip, knee and ankle. Its foot stands, and height has no slope. */
const row = (statement: number, rank: number, ...change: readonly number[]) =>
  ({ statement, rank, gives: change.every((one) => Math.abs(one) < 1e-6), change: Float64Array.from(change) });
const [height, ahead, level] = [row(0, 100, 0, 1e-14, 0), row(0, 100, -1, -0.6, -0.1), row(0, 100, 1, 1, 1)];

test("keys that are weaker than a foot leave it the freedom of the knee, whether or not they repeat each other", (): void => {
  const keys = [row(1, 1000, 1, 0, 0), row(1, 1000, 0, 1, 0), row(1, 1000, 0, 0, 1)];
  assert.deepEqual(listYields([height, ahead, level, ...keys], WEIGHTS, FREE), [0]);
  assert.deepEqual(listYields([height, ahead, level, level], WEIGHTS, FREE), [0]);
});

test("a foot lets nothing go where stronger rows or its own leave no freedom", (): void => {
  const locks = [row(-1, 0, 0, 1, 0)];
  assert.deepEqual(listYields([...locks, height, ahead, level], WEIGHTS, FREE), []);
  assert.deepEqual(listYields([height, ahead, level], WEIGHTS, Uint8Array.of(1, 0, 1)), []);
  assert.deepEqual(listYields([ahead, level], WEIGHTS, FREE), []);
});

test("counting independent firm rows scales linearly instead of rescanning per giving row", (): void => {
  const measure = (givingCount: number): number => {
    let rankReads: number = 0;
    const firmRows = Array.from({ length: 12 }, (_, index) => {
      const change = new Float64Array(16);
      change[index] = 1;
      const rankValue: number = (index + 1) * 10;
      return {
        statement: index,
        gives: false,
        change,
        get rank(): number {
          ++rankReads;
          return rankValue;
        },
      };
    });
    const givingRows = Array.from({ length: givingCount }, (_, index) => ({
      statement: 100 + index,
      rank: 55,
      gives: true,
      change: new Float64Array(16),
    }));
    const weights = new Float64Array(16).fill(1);
    const free = new Uint8Array(16).fill(1);
    const yielded = listYields([...firmRows, ...givingRows], weights, free);
    assert.equal(yielded.length, givingCount);
    return rankReads;
  };
  const small: number = measure(10);
  const doubled: number = measure(20);
  assert.equal(small, 12, "reads each firm row's rank once for 10 giving rows");
  assert.equal(doubled, 12, "reads each firm row's rank once for 20 giving rows");
});
