import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { pushBinaryMinHeap } from "./pushBinaryMinHeap";

describe("pushBinaryMinHeap", () => {
  const earlier = (a: number, b: number): boolean => a < b;

  test("keeps every parent no later than its children", () => {
    const heap: number[] = [];
    for (const entry of [9, 4, 7, 1, 8, 2, 6, 3, 5, 0]) {
      pushBinaryMinHeap(heap, entry, earlier);
      for (let child: number = 1; child < heap.length; child++)
        assert.ok(heap[(child - 1) >> 1]! <= heap[child]!, `${heap}`);
    }
    assert.equal(heap[0], 0);
  });

  test("sifts a new least entry to the root in log2(n) swaps", () => {
    const heap: number[] = [1, 2, 3, 4, 5, 6, 7];
    let comparisons: number = 0;
    pushBinaryMinHeap(heap, 0, (a: number, b: number): boolean => (++comparisons, a < b));
    assert.equal(heap[0], 0);
    // The new leaf at index 7 has ancestors 3, 1 and 0.
    assert.equal(comparisons, 3);
  });

  test("leaves an equal entry below its tie, keeping the strict order", () => {
    const first = { key: 1 };
    const second = { key: 1 };
    const heap: { key: number }[] = [first];
    pushBinaryMinHeap(heap, second, (a, b): boolean => a.key < b.key);
    assert.equal(heap[0], first);
  });
});
