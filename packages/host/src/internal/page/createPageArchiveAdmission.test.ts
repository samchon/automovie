import assert from "node:assert/strict";
import { test } from "vitest";

import { createPageArchiveAdmission } from "./createPageArchiveAdmission";

test.each([
  { slots: 2, bytes: 100 },
  { slots: 4, bytes: 10 },
])("admission holds $slots slots and $bytes bytes through slow writers", async ({ slots, bytes }) => {
  const server = new AbortController();
  const acquire = createPageArchiveAdmission(server.signal, slots, bytes);
  const active = new Set<number>();
  let peak: number = 0;
  let occupied: number = 0;
  const starts: number[] = [];
  async function transfer(size: number): Promise<() => void> {
    const release = await acquire(size);
    starts.push(size);
    active.add(size);
    occupied += size;
    peak = Math.max(peak, occupied);
    assert.ok(active.size <= slots && occupied <= bytes);
    return () => {
      active.delete(size);
      occupied -= size;
      release();
    };
  }
  const first = await transfer(6);
  const second = await transfer(4);
  const third = transfer(5);
  const fourth = transfer(3);
  await Promise.resolve();
  assert.deepEqual(starts, [6, 4]);
  first();
  const endThird = await third;
  assert.deepEqual(starts, [6, 4, 5]);
  second();
  const endFourth = await fourth;
  assert.deepEqual(starts, [6, 4, 5, 3]);
  endThird();
  endFourth();
  assert.deepEqual([peak, occupied, active.size], [10, 0, 0]);
});

test("shutdown cancels queued transfers without admitting another reader", async () => {
  const server = new AbortController();
  const acquire = createPageArchiveAdmission(server.signal, 1, 10);
  const release = await acquire(10);
  const queued = [1, 2, 3].map((size) => assert.rejects(acquire(size), { name: "AbortError" }));
  server.abort();
  release();
  await Promise.all(queued);
  await assert.rejects(acquire(1), { name: "AbortError" });
});
