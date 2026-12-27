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
