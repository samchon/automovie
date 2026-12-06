import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { createBinaryMinHeap } from "./createBinaryMinHeap";

void test("pops tied routes in node order across insertion orders", () => {
  const first = { distance: 2, node: 1 };
  const second = { distance: 2, node: 4 };
  const third = { distance: 3, node: 0 };
  const stale = { distance: 8, node: 1 };
  const entries = [first, stale, third, second];
  for (const order of [entries, [...entries].reverse()]) {
    const queue = createBinaryMinHeap<typeof first>(
      (a, b) => a.distance < b.distance || (a.distance === b.distance && a.node < b.node),
    );
    for (const entry of order) queue.push(entry);
    assert.equal(queue.size(), 4);
    for (const entry of [first, second, third, stale]) assert.equal(queue.pop(), entry);
    assert.equal(queue.size(), 0);
  }
});

void test("keeps each queue's entries apart", () => {
  const earlier = (a: number, b: number): boolean => a < b;
  const left = createBinaryMinHeap<number>(earlier);
  const right = createBinaryMinHeap<number>(earlier);
  left.push(3);
  right.push(1);
  left.push(2);
  assert.equal(left.pop(), 2);
  assert.equal(right.pop(), 1);
  assert.equal(left.size(), 1);
  assert.equal(right.size(), 0);
});
