import assert from "node:assert/strict";
import { test } from "vitest";

import { passThrough } from "./passThrough";
import { readTerm } from "./readTerm";
import { solveSizes } from "./solveSizes";

test.each([[0.5], [0.45, 0.451, 0.75], Array.from({ length: 60 }, (_, i) => (i + 1) / 61)].map((seconds) => ({ seconds, count: seconds.length })))(
  "the spline passes $count places with no change at either end", ({ seconds }): void => {
    const values = seconds.map((second) => Float64Array.of(second, -2 * second));
    const terms = passThrough(0, seconds, 1, [0.44, 0.8], values);
    assert.equal(terms.length, 2);
    terms.forEach((term, component) => {
      for (const [i, second] of seconds.entries()) {
        for (const side of ["left", "right"] as const)
          assert.ok(Math.abs(readTerm(term, second, side)[0] - values[i]![component]!) < 1e-10);
      }
      for (const second of [0, 1]) {
        const [value, rate] = readTerm(term, second, second === 0 ? "right" : "left");
        assert.ok(Math.abs(value) < 1e-10 && Math.abs(rate) < 1e-10);
      }
    });
  },
);

test("sixty through points need only a band even when a pivot moves by two rows", (): void => {
  const count: number = 64;
  // The second lower diagonal wins the first pivot. Its row reaches four columns ahead.
  const rows = Array.from({ length: count }, (_, row) => Array.from({ length: count }, (_, column) =>
    Math.abs(row - column) > 2 ? 0 : row === column ? 4 : row === 2 && column === 0 ? 8 : 0.25));
  const right = (): Float64Array[] => rows.map((_, row) => Float64Array.of(row, 1 - row));
  const expected = solveSizes(rows.map((row) => row.slice()), right());
  assert.ok(typeof expected !== "number");
  let reads: number = 0;
  const packed = rows.map((row) => {
    const entries: number[] = Array.from({ length: 7 }, () => 0);
    row.forEach((value, column) => {
      if (value !== 0) entries[column % 7] = value;
    });
    return entries;
  });
  const measured = packed.map((row) => new Proxy(row, {
    get(target, key, receiver) {
      if (key !== "length") ++reads;
      return Reflect.get(target, key, receiver);
    },
  }));
  const result = solveSizes(measured, right(), 2);
  assert.deepEqual(result, expected);
  assert.ok(reads < 32 * count, `${reads} coefficient reads`);
});
