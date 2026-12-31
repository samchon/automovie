import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareBalance } from "./prepareBalance";

/** Private columns of a branch with three rows. */
const PRIVATE = 4;

const BRANCH: readonly (readonly number[])[] = [
  [1, 0.5, 0, 0],
  [0, 1, 0.5, 0],
  [0.25, 0, 1, 1],
];

/** Branches that hang together by two shared shifts alone, which stand first. */
function branches(count: number) {
  const width = 2 + PRIVATE * count;
  const rows = Array.from({ length: 3 * count }, (_, i) => {
    const row = new Float64Array(width);
    row[0] = 1;
    row[1] = i % 2 === 0 ? 0.5 : -1;
    row.set(BRANCH[i % 3]!, 2 + PRIVATE * Math.floor(i / 3));
    return row;
  });
  const weights = Float64Array.from({ length: width }, (_, i) => 1 + (i % 3));
  return { rows, weights, free: new Uint8Array(width).fill(1), right: Float64Array.from(rows, (_, i) => i % 5 - 1.5) };
}

/** Run something and list the lengths of the arrays that it makes. */
function lengthsOf<T>(run: () => T): { readonly value: T; readonly lengths: readonly number[] } {
  const original = globalThis.Float64Array;
  const lengths: number[] = [];
  try {
    globalThis.Float64Array = new Proxy(original, {
      construct(target, args) {
        const made = Reflect.construct(target, args) as Float64Array;
        lengths.push(made.length);
        return made;
      },
    });
    return { value: run(), lengths };
  } finally {
    globalThis.Float64Array = original;
  }
}

/** The step of independent rows is the only one that meets them and lies in their weighted span. */
function meets(rows: readonly Float64Array[], step: Float64Array, right: Float64Array): void {
  for (const [i, row] of rows.entries()) {
    const value = row.reduce((sum, one, u) => sum + one * step[u]!, 0);
    assert.ok(Math.abs(value - right[i]!) < 1e-10, `row ${i} reads ${value} for ${right[i]}`);
  }
}

describe("branches with shared columns", () => {
  test("twice the branches take twice the storage, and a pin of the root alone takes the whole matrix", () => {
    const total = (count: number, pinned: boolean): number => {
      const { rows, weights, free, right } = branches(count);
      if (pinned) {
        const row = new Float64Array(weights.length);
        row[0] = 1;
        rows.push(row);
      }
      const asked = pinned ? Float64Array.of(...right, 0.25) : right;
      const { value: step, lengths } = lengthsOf(() => {
        const balance = prepareBalance(rows, weights, free);
        assert.equal(new Set(balance.groups).size, 1);
        assert.ok(balance.repeats.every((one) => one === 0));
        return balance.pull(balance.load(asked));
      });
      meets(rows, step, asked);
      assert.equal(lengths.some((length) => length >= rows.length ** 2), pinned);
      return lengths.reduce((sum, length) => sum + length, 0);
    };
    // Linear storage doubles, and a whole matrix takes nearly four times as much.
    assert.ok(total(16, false) < 2.5 * total(8, false));
    assert.ok(total(16, true) > 2.5 * total(8, true));
  });

  test("a change of one branch moves the others through the shared shifts", () => {
    const { rows, weights, free, right } = branches(8);
    const balance = prepareBalance(rows, weights, free);
    const before = balance.pull(balance.load(right));
    const edited = right.slice();
    edited[0] = edited[0]! + 1;
    const after = balance.pull(balance.load(edited));
    meets(rows, before, right);
    meets(rows, after, edited);
    assert.ok(Math.abs(after[0]! - before[0]!) > 1e-3);
    for (let i = 2 + PRIVATE; i < after.length; i += PRIVATE)
      assert.ok(Math.abs(after[i]! - before[i]!) > 1e-6);
  });

  test("weak branches whose loads cancel in the shared shifts need no whole matrix", () => {
    const { rows, free } = branches(8);
    const weights = new Float64Array(free.length).fill(1);
    for (const [i, row] of rows.entries()) {
      row[1] = [0.5, -1, 0.25][i % 3]!;
      for (let u = 2; u < row.length; ++u) row[u] = row[u]! / 64;
    }
    // Alike branches with shares that add up to nothing leave the shifts in place.
    const shares = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, -2.8];
    const right = Float64Array.from(rows, (_, i) => shares[Math.floor(i / 3)]! * (i % 3 - 0.5));
    const { value: step, lengths } = lengthsOf(() => {
      const balance = prepareBalance(rows, weights, free);
      return balance.pull(balance.load(right));
    });
    meets(rows, step, right);
    assert.ok(Math.abs(step[0]!) < 1e-9 && Math.abs(step[1]!) < 1e-9, `the shifts move by ${step[0]} and ${step[1]}`);
    assert.ok(lengths.every((length) => length < rows.length ** 2));
  });

  test("columns that reach a stop leave their branch until it has too few of its own", () => {
    const { rows, weights, free, right } = branches(8);
    for (const [column, whole] of [[2 + 3, false], [2 + 2, true]] as const) {
      free[column] = 0;
      const { value: step, lengths } = lengthsOf(() => {
        const balance = prepareBalance(rows, weights, free);
        return balance.pull(balance.load(right));
      });
      meets(rows, step, right);
      assert.equal(step[column], 0);
      assert.equal(lengths.some((length) => length >= rows.length ** 2), whole);
    }
  });

  test("a repeated row and a nearly lost pivot go to the whole matrix, which names what repeats", () => {
    const repeated = branches(8);
    repeated.rows[4] = repeated.rows[3]!.slice();
    const weak = branches(8);
    for (const row of weak.rows.slice(3, 6))
      for (let u = 2; u < row.length; ++u) row[u] = row[u]! * 1e-4;
    for (const [{ rows, weights, free }, expected] of [[repeated, [4]], [weak, []]] as const) {
      const { value, lengths } = lengthsOf(() => prepareBalance(rows, weights, free));
      assert.deepEqual(Array.from(value.repeats.entries()).flatMap(([i, one]) => one === 1 ? [i] : []), expected);
      assert.ok(lengths.some((length) => length >= rows.length ** 2));
    }
  });
});
