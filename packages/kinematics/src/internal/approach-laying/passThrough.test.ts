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

test.each([32, 64])("%i spline equations need only a band even when a pivot moves by two rows", (count): void => {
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
  const input = right();
  const buffers = new Set(input);
  const result = solveSizes(measured, input, 2);
  assert.deepEqual(result, expected);
  assert.ok(reads > 0);
  assert.ok(reads < 32 * count, `${reads} coefficient reads`);
  assert.ok(typeof result !== "number");
  assert.ok(result.every((row) => buffers.has(row)), "solveSizes must reduce right-hand sides in place");
  for (const [i, row] of rows.entries())
    for (const [c, value] of [i, 1 - i].entries()) {
      const computed = row.reduce<number>((sum, factor, j) => sum + factor * result[j]![c]!, 0);
      assert.ok(Math.abs(computed - value) < 1e-10);
    }
});

test("a singular band reports the first open column, even after a row exchange", (): void => {
  // The last two equations coincide and the middle column cannot affect either of them.
  const matrix = [[0, 0, 1], [1, 0, 2], [1, 0, 2]];
  const result = solveSizes(matrix.map((row) => [...row, 0, 0, 0, 0]), [2, 5, 5].map((n) => Float64Array.of(n)), 2);
  assert.equal(result, 1);
});

test("a symmetric through point keeps its height and zero slope at the middle", (): void => {
  const [curve] = passThrough(0, [0.5], 1, [0, 1], [Float64Array.of(1)]);
  assert.deepEqual(curve!.times, Float64Array.of(0, 0.25, 0.5, 0.75, 1));
  for (const side of ["left", "right"] as const) {
    const [height, slope] = readTerm(curve!, 0.5, side);
    assert.ok(Math.abs(height - 1) < 1e-12);
    assert.ok(Math.abs(slope) < 1e-12);
  }
});

test("the two bends each need a distinct second and a pivot at the threshold still decides the rate", () => {
  const next = 1 + Number.EPSILON;
  const values = [Float64Array.of(1)];
  assert.deepEqual(passThrough(1, [next], 2, [1, 2], values), []);
  assert.deepEqual(passThrough(0, [1], next, [0, next], values), []);
  assert.equal(solveSizes([[5e-7]], [Float64Array.of(2e-6)]), 0);
  assert.deepEqual(solveSizes([[1e-6]], [Float64Array.of(2e-6)]), [Float64Array.of(2)]);
});
