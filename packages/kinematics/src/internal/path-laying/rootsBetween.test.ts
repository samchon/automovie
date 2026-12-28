import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { rootsBetween } from "./rootsBetween";

/** `(x - 0.1) (x - 0.4) (x - 0.7)`. */
const CUBIC = [-0.028, 0.39, -1.2, 1] as const;

type Read = (coefficients: readonly number[], at: number) => number;
const valueAt: Read = (coefficients, at) => coefficients.reduceRight((sum, one) => sum * at + one, 0);

/** The product of `x - root` for each root, times `x² + 1` as often as stated. */
const withRoots = (roots: readonly number[], rootless: number = 0): readonly number[] => {
  const times = (a: readonly number[], b: readonly number[]): readonly number[] => {
    const product = new Array<number>(a.length + b.length - 1).fill(0);
    a.forEach((one, i) => b.forEach((other, j) => (product[i + j]! += one * other)));
    return product;
  };
  return [...roots.map((root) => [-root, 1]), ...Array.from({ length: rootless }, () => [1, 0, 1])].reduce(times, [1]);
};

/** The roots with the number of values that were read for them. */
const counted = (find: (read: Read) => readonly number[]): { readonly roots: readonly number[]; readonly reads: number } => {
  let reads = 0;
  const roots = find((coefficients, at) => {
    ++reads;
    return valueAt(coefficients, at);
  });
  return { roots, reads };
};

/** The way through every slope down to the constant, with each stretch halved to the stated width. */
const halved = (coefficients: readonly number[], from: number, to: number, near: number, read: Read): readonly number[] => {
  if (coefficients.length < 2) return [];
  const borders = [from, ...halved(coefficients.slice(1).map((one, index) => one * (index + 1)), from, to, near, read), to];
  return borders.slice(1).flatMap((border, index) => {
    let [low, high] = [borders[index]!, border];
    const begin = read(coefficients, low);
    if (begin * read(coefficients, high) >= 0) return [];
    while (high - low > near) {
      const middle = (low + high) / 2;
      if (middle <= low || middle >= high) break;
      if (read(coefficients, middle) * begin > 0) low = middle;
      else high = middle;
    }
    return [(low + high) / 2];
  });
};

test("each root lies within the stated width, and one outside is none", (): void => {
  for (const near of [1e-3, 1e-9]) {
    const roots = rootsBetween(CUBIC, 0, 0.5, near);
    assert.equal(roots.length, 2);
    [0.1, 0.4].forEach((root, index) => assert.ok(nclose(roots[index]!, root, near)));
  }
});

test("a width below the step of a number ends too", (): void => {
  const roots = rootsBetween([-1e9 - 0.3, 1], 0, 2e9, 0);
  assert.ok(nclose(roots[0]!, 1e9 + 0.3, 1e-6));
  const [root, ...others] = rootsBetween([-2e27, 0, 0, 1], 0, 2e9, 0);
  assert.ok(others.length === 0 && nclose(root!, 1e9 * Math.cbrt(2), 1e-6), `${root}`);
});

test("the same roots as by halving every slope, in far fewer readings", (): void => {
  let state = 11;
  const random = (): number => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
  const [fast, slow] = [[], []] as [number[], number[]];
  for (let round = 0; round < 200; ++round) {
    // Some of the roots lie outside of the interval from 0.2 to 1.
    const chosen = Array.from({ length: 1 + (round % 5) }, (_, index) => (index + 0.15 + 0.7 * random()) / (1 + (round % 5))).sort((a, b) => a - b);
    const polynomial = withRoots(chosen, round % 3);
    const inside = chosen.filter((root) => root > 0.2);
    const found = counted((read) => rootsBetween(polynomial, 0.2, 1, 1e-9, read));
    const old = counted((read) => halved(polynomial, 0.2, 1, 1e-9, read));
    for (const { roots } of [found, old]) {
      assert.equal(roots.length, inside.length, `round ${round}: ${roots.join(" ")} for ${inside.join(" ")}`);
      inside.forEach((root, index) => assert.ok(nclose(roots[index]!, root, 2e-9), `round ${round}: ${roots[index]} for ${root}`));
    }
    fast.push(found.reads);
    slow.push(old.reads);
    // The end of each level, and a root or a border of a level costs one reading and one solve.
    const levels = Math.max(0, polynomial.length - 3);
    const borders = (levels * (levels + 1)) / 2 + levels * inside.length;
    assert.ok(found.reads <= levels + 16 * borders, `round ${round}: ${found.reads} readings`);
  }
  const total = (reads: readonly number[]): number => reads.reduce((sum, one) => sum + one, 0);
  assert.ok(4 * total(fast) < total(slow), `${total(fast)} readings, by halving ${total(slow)}`);
});

test("control values of one sign end the search with a single reading, however many slopes turn", (): void => {
  // It stays over zero, and halving looks for the turns of each slope all the same.
  const above = [3, -1, 0.5, -1, 0.5, -0.2, 0.1];
  const { roots, reads } = counted((read) => rootsBetween(above, 0, 1, 0, read));
  assert.deepEqual([roots, reads], [[], 1]);
  assert.ok(counted((read) => halved(above, 0, 1, 0, read)).reads > 50);
});

test("one change of the control values leads to its root without any slope", (): void => {
  const { roots, reads } = counted((read) => rootsBetween([-0.5, 1, 1, 1, 1], 0, 1, 1e-9, read));
  const [root] = roots;
  assert.ok(roots.length === 1 && Math.abs(valueAt([-0.5, 1, 1, 1, 1], root!)) < 1e-8);
  assert.ok(reads <= 14, `${reads} readings`);
});

test("a value of zero at an end is no root within, a double root is none and a triple one is one", (): void => {
  assert.deepEqual(rootsBetween([0, 0, 1, 1], 0, 1, 1e-9), []);
  const [second, ...none] = rootsBetween(withRoots([0, 0.5, 2]), 0, 1, 1e-9);
  assert.ok(none.length === 0 && nclose(second!, 0.5, 1e-9));
  assert.deepEqual(rootsBetween(withRoots([0.5, 0.5]), 0, 1, 1e-9), []);
  const [triple, ...more] = rootsBetween(withRoots([0.5, 0.5, 0.5]), 0, 1, 1e-9);
  assert.ok(more.length === 0 && nclose(triple!, 0.5, 1e-5), `${triple}`);
});

test("a constant, a line and powers that are not there", (): void => {
  assert.deepEqual(rootsBetween([], 0, 1, 1e-9), []);
  assert.deepEqual(rootsBetween([1], 0, 1, 1e-9), []);
  assert.deepEqual(rootsBetween([0, 0, 0, 0], 0, 1, 1e-9), []);
  assert.deepEqual(rootsBetween([-0.25, 1, 0, 0, 0], 0, 1, 1e-9), [0.25]);
});
