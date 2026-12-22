import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { prepareDenseCholesky } from "../dense-linear-algebra/prepareDenseCholesky";
import type { IBlockCholesky } from "./IBlockCholesky";
import type { IBlockCholeskyPattern } from "./IBlockCholeskyPattern";
import { prepareBlockCholesky } from "./prepareBlockCholesky";

const range = (count: number): number[] =>
  Array.from({ length: count }, (_, i) => i);

const generator = (seed: number): (() => number) => {
  let state: number = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2147483648 - 1;
  };
};

const chain = (from: number, count: number): [number, number][] =>
  range(count - 1).map((i): [number, number] => [from + i, from + i + 1]);

const firsts = (sizes: readonly number[]): number[] => {
  const first: number[] = [0];
  for (const size of sizes) first.push(first[first.length - 1]! + size);
  return first;
};

/**
 * The Gram matrix of random rows, each over one pair of joined blocks, with
 * variable `i` measured in units of `scale(i)`.
 */
const gram = (
  pattern: IBlockCholeskyPattern,
  scale: (i: number) => number,
): number[][] => {
  const next = generator(7);
  const first: number[] = firsts(pattern.sizes);
  const total: number = first[pattern.sizes.length]!;
  const matrix: number[][] = range(total).map(() =>
    new Array<number>(total).fill(0),
  );
  const add = (a: number, b: number): void => {
    const at: number[] = [...new Set([a, b])].flatMap((block) =>
      range(pattern.sizes[block]!).map((i) => first[block]! + i),
    );
    for (const _ of range(at.length)) {
      const row: number[] = at.map((i) => next() * scale(i));
      at.forEach((i, k) =>
        at.forEach((j, l) => (matrix[i]![j]! += row[k]! * row[l]!)),
      );
    }
  };
  for (const [a, b] of pattern.pairs) add(a, b);
  range(pattern.sizes.length).forEach((block) => add(block, block));
  return matrix;
};

const load = (
  target: IBlockCholesky,
  pattern: IBlockCholeskyPattern,
  matrix: readonly (readonly number[])[],
): void => {
  const first: number[] = firsts(pattern.sizes);
  target.values.fill(0);
  range(pattern.sizes.length).forEach((column) =>
    range(pattern.sizes.length).forEach((row) => {
      const at: number = row < column ? -1 : target.offset(row, column);
      if (at === -1) return;
      const width: number = pattern.sizes[column]!;
      for (const i of range(pattern.sizes[row]!))
        for (const j of range(width))
          // The upper triangle of a diagonal block is not read.
          target.values[at + i * width + j] =
            row === column && j > i
              ? 1e300
              : matrix[first[row]! + i]![first[column]! + j]!;
    }),
  );
};

/** Largest residual in units of the backward error bound of a Cholesky solve. */
const residual = (
  matrix: readonly (readonly number[])[],
  damping: Float64Array,
  x: Float64Array,
  rhs: Float64Array,
): number => {
  const count: number = x.length;
  const root: number[] = range(count).map((i) =>
    Math.sqrt(matrix[i]![i]! + damping[i]!),
  );
  const size: number = range(count).reduce(
    (sum, j) => sum + root[j]! * Math.abs(x[j]!),
    0,
  );
  // Higham, Accuracy and Stability of Numerical Algorithms, theorem 10.4.
  const bound: number = (3 * count + 1) * Number.EPSILON * size;
  return Math.max(
    ...range(count).map(
      (i) =>
        Math.abs(
          range(count).reduce(
            (sum, j) => sum + matrix[i]![j]! * x[j]!,
            damping[i]! * x[i]! - rhs[i]!,
          ),
        ) /
        (root[i]! * bound),
    ),
  );
};

const PATTERNS: Record<string, IBlockCholeskyPattern> = {
  "one block": { sizes: [13], pairs: [] },
  "a chain of unequal blocks": { sizes: [6, 9, 7, 1, 8, 5, 4], pairs: chain(0, 7) },
  "a chain with shared blocks numbered first": {
    sizes: [3, 6, 2, 10, 11, 12, 13, 10, 11],
    pairs: [
      ...chain(3, 6),
      ...range(6).flatMap((i): [number, number][] => [
        [0, 3 + i],
        [3 + i, 0],
        [1, 3 + i],
      ]),
      [5, 2],
      [2, 8],
      [4, 4],
    ],
  },
  "two chains joined at some keys": {
    sizes: range(12).map((i) => 5 + (i % 3)),
    pairs: [...chain(0, 6), ...chain(6, 6), [0, 6], [3, 9], [4, 10]],
  },
  "blocks nothing joins": { sizes: [4, 3, 5], pairs: [] },
};

describe("prepareBlockCholesky", () => {
  for (const [name, pattern] of Object.entries(PATTERNS)) {
    const total: number = firsts(pattern.sizes)[pattern.sizes.length]!;
    const rhs: Float64Array = Float64Array.from(range(total), (i) =>
      Math.sin(3 * i + 1),
    );

    it(`agrees with the dense factorization on ${name}`, () => {
      const matrix: number[][] = gram(pattern, () => 1);
      const damping: Float64Array = Float64Array.from(
        range(total),
        (i) => 0.1 + 0.01 * i,
      );
      const factor: IBlockCholesky = prepareBlockCholesky(pattern);
      load(factor, pattern, matrix);
      const before: Float64Array = factor.values.slice();
      assert.equal(factor.factor(damping), -1);
      assert.deepEqual(factor.values, before);
      const actual: Float64Array = new Float64Array(total);
      factor.solve(rhs, actual);
      const expected: number[] = prepareDenseCholesky(
        matrix,
        Array.from(damping),
      )!(Array.from(rhs));
      const largest: number = Math.max(...expected.map(Math.abs));
      expected.forEach((value, i) =>
        assert.ok(
          Math.abs(actual[i]! - value) <= 1e-11 * largest,
          `${i}: ${actual[i]} against ${value}`,
        ),
      );
    });

    it(`leaves the residual of a stable solve on badly scaled units over ${name}`, () => {
      // Diagonal entries from about 1e-6 to about 1e8.
      const matrix: number[][] = gram(
        pattern,
        (i) => 10 ** (-3 + ((7 * i) % 15) / 2),
      );
      const damping: Float64Array = Float64Array.from(
        range(total),
        (i) => 1e-9 * matrix[i]![i]!,
      );
      const factor: IBlockCholesky = prepareBlockCholesky(pattern);
      load(factor, pattern, matrix);
      assert.equal(factor.factor(damping), -1);
      const x: Float64Array = rhs.slice();
      factor.solve(x, x);
      const worst: number = residual(matrix, damping, x, rhs);
      assert.ok(worst <= 1, `${worst} times the bound`);
    });
  }

  it("names the block without a positive pivot and factors again after it", () => {
    const pattern: IBlockCholeskyPattern = {
      sizes: [2, 2, 2],
      pairs: [
        [0, 1],
        [1, 2],
      ],
    };
    const factor: IBlockCholesky = prepareBlockCholesky(pattern);
    const identity: number[][] = range(6).map((i) =>
      range(6).map((j) => (i === j ? 1 : 0)),
    );
    const none: Float64Array = new Float64Array(6);
    load(factor, pattern, identity);
    assert.equal(factor.factor(none), -1);
    const expected: Float64Array = Float64Array.of(1, 2, 3, 4, 5, 6);
    const actual: Float64Array = new Float64Array(6);
    factor.solve(expected, actual);
    assert.deepEqual(actual, expected);

    // Variables 1 and 2 become one direction: determinant 1 - 1 = 0.
    identity[1]![2] = 1;
    identity[2]![1] = 1;
    load(factor, pattern, identity);
    assert.equal(factor.factor(none), 1);
    // Damping restores 2 x 1 - 1 > 0. The pair [[2, 1], [1, 2]] solves [2, 3] to [1/3, 4/3].
    assert.equal(factor.factor(new Float64Array(6).fill(1)), -1);
    factor.solve(expected, actual);
    [1 / 2, 1 / 3, 4 / 3, 2, 5 / 2, 3].forEach((value, i) =>
      assert.ok(Math.abs(actual[i]! - value) <= 1e-15, `${i}: ${actual[i]}`),
    );

    identity[1]![2] = 0;
    identity[2]![1] = 0;
    identity[5]![5] = -1;
    load(factor, pattern, identity);
    assert.equal(factor.factor(none), 2);
    identity[5]![5] = 1;
    load(factor, pattern, identity);
    assert.equal(factor.factor(none), -1);
    factor.solve(expected, actual);
    assert.deepEqual(actual, expected);
  });

  it("refuses a dependent row at any scale and accepts an independent one", () => {
    // The third column equals the first, in units of 1e-20 to 1e20.
    const pattern: IBlockCholeskyPattern = { sizes: [2, 1], pairs: [[0, 1]] };
    const factor: IBlockCholesky = prepareBlockCholesky(pattern);
    for (const unit of [1e-20, 1, 1e20]) {
      const scale: number[] = [1, 0.7, unit];
      const rows = (bend: number): number[][] => [
        [0.1, 0.9, 0.1],
        [0.2, 0.3, 0.2 + bend],
        [0.3, -0.4, 0.3],
      ];
      const matrix = (bend: number): number[][] =>
        range(3).map((i) =>
          range(3).map((j) =>
            rows(bend).reduce(
              (sum, row) => sum + row[i]! * scale[i]! * row[j]! * scale[j]!,
              0,
            ),
          ),
        );
      // Block 0 has the lower degree, so block 1 is the one left without a pivot.
      load(factor, pattern, matrix(0));
      assert.equal(factor.factor(new Float64Array(3)), 1, `unit ${unit}`);
      load(factor, pattern, matrix(1e-3));
      assert.equal(factor.factor(new Float64Array(3)), -1, `unit ${unit}`);
    }
  });

  it("has no block for a pair the pattern does not hold", () => {
    const factor: IBlockCholesky = prepareBlockCholesky({
      sizes: [2, 3, 4],
      pairs: [
        [1, 0],
        [1, 2],
      ],
    });
    assert.equal(factor.offset(2, 0), -1);
    // 2 x 2 + 3 x 2 + 3 x 3 + 4 x 3 + 4 x 4 entries.
    assert.equal(factor.values.length, 47);
  });
});
