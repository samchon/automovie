import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IIndexMinHeap } from "./IIndexMinHeap";
import { createIndexMinHeap } from "./createIndexMinHeap";

describe("createIndexMinHeap", () => {
  test("indexed decreases leave exactly one key per node across ties and reuse", () => {
    for (const n of [16, 32]) {
      const slots = new Uint32Array(n);
      const heap = createIndexMinHeap(slots);
      for (let i = n - 1; i >= 0; --i) heap.push(i + n, i);
      for (let i = n - 1; i >= 0; --i) {
        heap.push(i % 2, i);
        heap.push(n, i);
        assert.equal(heap.size(), n);
      }
      for (let i = 0; i < n; ++i) {
        const expected = (2 * i) % n + Math.floor(2 * i / n);
        assert.equal(heap.pop(), expected);
        assert.equal(slots[expected], 0);
      }
      heap.push(5, 1);
      assert.equal(heap.pop(), 1);
    }
  });

  test("returns entries by key and then by index, whatever order they came in", () => {
    // 37 generates the residues modulo 101, so every index comes once and the
    // keys repeat seven at a time.
    const heap: IIndexMinHeap = createIndexMinHeap();
    const entries: [number, number][] = [];
    for (let i: number = 0; i < 101; ++i) {
      const index: number = (37 * i) % 101;
      const key: number = (index * 5) % 14;
      heap.push(key, index);
      entries.push([key, index]);
    }
    entries.sort(
      (a: [number, number], b: [number, number]): number =>
        a[0] - b[0] || a[1] - b[1],
    );
    for (const [key, index] of entries) {
      assert.equal(heap.key(), key);
      assert.equal(heap.pop(), index);
    }
    assert.equal(heap.size(), 0);
  });

  test("keeps its order while entries come and go", () => {
    const heap: IIndexMinHeap = createIndexMinHeap();
    heap.push(3, 0);
    heap.push(1, 1);
    assert.equal(heap.pop(), 1);
    heap.push(2, 2);
    heap.push(2, 2);
    assert.equal(heap.size(), 3);
    assert.deepEqual([heap.pop(), heap.pop(), heap.pop()], [2, 2, 0]);
  });
});
