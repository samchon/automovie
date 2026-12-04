import { assert, test } from "../../../../../test/src/support/unit";

import { createBinaryMinHeap } from "./createBinaryMinHeap";
import { popBinaryMinHeap } from "./popBinaryMinHeap";
import { pushBinaryMinHeap } from "./pushBinaryMinHeap";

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

void test("restores the caller's frontier after interleaved inserts and removals", () => {
  const frontier: number[] = [];
  const earlier = (a: number, b: number): boolean => a < b;
  for (const entry of [8, 4, 6, 1, 9, 5]) pushBinaryMinHeap(frontier, entry, earlier);
  assert.equal(popBinaryMinHeap(frontier, earlier), 1);
  pushBinaryMinHeap(frontier, -2, earlier);
  pushBinaryMinHeap(frontier, 10, earlier);
  const ordered: number[] = [];
  while (frontier.length) ordered.push(popBinaryMinHeap(frontier, earlier));
  assert.deepEqual(ordered, [-2, 4, 5, 6, 8, 9, 10]);
});
