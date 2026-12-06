import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { popBinaryMinHeap } from "./popBinaryMinHeap";

describe("popBinaryMinHeap", () => {
  const earlier = (a: number, b: number): boolean => a < b;

  test("returns entries of a heap array in ascending order", () => {
    // A valid min-heap layout of 0..8.
    const heap: number[] = [0, 1, 4, 2, 3, 7, 5, 8, 6];
    const ordered: number[] = [];
    while (heap.length) ordered.push(popBinaryMinHeap(heap, earlier));
    assert.deepEqual(ordered, [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  });

  test("empties a one-entry heap without reordering", () => {
    const heap: number[] = [5];
    assert.equal(popBinaryMinHeap(heap, earlier), 5);
    assert.equal(heap.length, 0);
  });

  test("restores the heap order after each removal", () => {
    const heap: number[] = [1, 3, 2, 7, 4, 5, 6];
    popBinaryMinHeap(heap, earlier);
    for (let child: number = 1; child < heap.length; child++)
      assert.ok(heap[(child - 1) >> 1]! <= heap[child]!, `${heap}`);
  });
});
