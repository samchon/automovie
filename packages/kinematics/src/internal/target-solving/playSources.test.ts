import assert from "node:assert/strict";
import { test } from "vitest";

import { playSources } from "./playSources";

test.each([1, 32, 64])("only reachable sources of %i bodies are read, each at most once", (count) => {
  const direct = Array.from({ length: count }, () => new Map<number, number>());
  const reads: number[] = [];
  const counted = direct.map((_, i) => i);
  const rows = counted.map(() => new Map<number, number>());
  for (const i of counted)
    Object.defineProperty(rows, i, { get() {
      reads.push(i);
      return direct[i]!;
    } });
  assert.deepEqual(playSources(rows, new Set(), 0), new Map([[0, Infinity]]));
  assert.deepEqual(reads, [0]);
  reads.length = 0;
  for (let i = 1; i < count; ++i) direct[i - 1]!.set(i, count - i);
  direct[count - 1]!.set(0, Infinity);
  const chain = playSources(rows, new Set(), 0);
  assert.deepEqual(reads, counted);
  for (const i of counted) assert.equal(chain.get(i), i === 0 ? Infinity : count - i);
  reads.length = 0;
  const followed = playSources(rows, new Set([0]), 0);
  assert.deepEqual(reads, []);
  for (const i of counted) assert.equal(followed.get(i), Infinity);
});

test("a later route extends a held source without revisiting its outgoing links", () => {
  const direct = [
    new Map([[1, 1], [2, 4], [4, 8]]),
    new Map([[3, 6]]),
    new Map([[1, 3]]),
    new Map([[0, 4]]),
    new Map<number, number>(),
  ];
  assert.deepEqual(playSources(direct, new Set(), 0), new Map([[0, Infinity], [1, 3], [2, 4], [3, 3], [4, 8]]));
  direct.push(new Map());
  const held = playSources(direct, new Set([1]), 0);
  assert.equal(held.get(5), 3);
  assert.equal(held.get(4), 8);
});
