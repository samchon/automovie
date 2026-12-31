import assert from "node:assert/strict";
import { test } from "vitest";

import { orderedIndex } from "./orderedIndex";

/** Keys that count how often one of them is read. */
const counted = (values: readonly number[]) => {
  const reads: { count: number } = { count: 0 };
  const keys = values.map((value) => ({
    get value(): number {
      ++reads.count;
      return value;
    },
  }));
  return { keys, reads };
};

/** Positions by key, where a stable sort keeps the earlier of two equal ones first. */
const sorted = (values: readonly number[]): readonly number[] =>
  values.map((_, i) => i).sort((a, b) => values[a]! - values[b]!);

/** Keys of which the one in the middle of the open range is always its greatest. */
const steep = (size: number): readonly number[] => {
  const order: number[] = Array.from({ length: size }, (_, i) => i);
  const keys: number[] = new Array<number>(size).fill(0);
  for (let high: number = size - 1; high > 0; --high) {
    const middle: number = Math.floor((high + 1) / 2);
    keys[order[middle]!] = high;
    order[middle] = order[high]!;
  }
  return keys;
};

test("each rank gives the position that a stable sort puts there", (): void => {
  const lists: readonly (readonly number[])[] = [
    [7],
    [2, 1],
    [3, 3, 3, 3, 3, 3, 3],
    [0, -0, 0, -1, -0],
    [5, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5],
    Array.from({ length: 40 }, (_, i) => i),
    Array.from({ length: 40 }, (_, i) => 40 - i),
    Array.from({ length: 41 }, (_, i) => (i * 17) % 7),
    steep(64),
  ];
  for (const values of lists)
    assert.deepEqual(values.map((_, rank) => orderedIndex(values, rank)), sorted(values));
  for (const rank of [-1, 2, 0.5, Infinity]) assert.equal(orderedIndex([4, 3], rank), undefined);
  assert.equal(orderedIndex([], 0), undefined);
});

test("an end rank compares each key once, and an inner one stays linear on keys against its pivots", (): void => {
  for (const size of [512, 1024]) {
    const values: readonly number[] = steep(size);
    for (const [rank, at] of [[0, sorted(values)[0]], [size - 1, sorted(values).at(-1)]] as const) {
      const { keys, reads } = counted(values);
      assert.equal(orderedIndex(keys, rank), at);
      assert.equal(reads.count, 2 * (size - 1));
    }
    const { keys, reads } = counted(values);
    assert.equal(orderedIndex(keys, 1), sorted(values)[1]);
    // Midpoint partitions compare at most 2 N times. Medians of five compare at most 2 N times in
    // groups and N times in the partition, for N, N / 5 and 7 N / 10 in turn: 30 N in all.
    const bound: number = 2 * (2 + 30) * size;
    assert.ok(reads.count <= bound, `${reads.count} reads of ${size} keys`);

    const control = counted(values);
    assert.equal(selectByMidpoint(control.keys, 1), sorted(values)[1]);
    assert.ok(control.reads.count > bound);
  }
});

/** The same selection without medians. */
function selectByMidpoint(keys: readonly { readonly value: number }[], rank: number): number {
  const order: number[] = keys.map((_, i) => i);
  const swap = (a: number, b: number): void => {
    [order[a], order[b]] = [order[b]!, order[a]!];
  };
  let [low, high]: [number, number] = [0, order.length - 1];
  while (low < high) {
    swap(low + Math.floor((high - low + 1) / 2), high);
    let next: number = low;
    for (let i: number = low; i < high; ++i)
      if (keys[order[i]!]!.value < keys[order[high]!]!.value) swap(next++, i);
    swap(next, high);
    if (next === rank) break;
    if (next < rank) low = next + 1;
    else high = next - 1;
  }
  return order[rank]!;
}
