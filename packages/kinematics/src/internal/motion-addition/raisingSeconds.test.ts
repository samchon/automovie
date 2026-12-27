import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { raisingSeconds } from "./raisingSeconds";

const WHOLE = { start: 0, end: 10 };

test("a chain of neighbours cannot hide a key far from the last kept one", () => {
  const keys = Array.from({ length: 7 }, (_, index) => 1 + index * 0.00000075);
  for (const order of [keys, keys.slice().reverse()])
    assert.deepEqual(raisingSeconds(WHOLE, order, [], 0), [0, keys[0], keys[2], keys[4], keys[6], 10]);
});
const HELD = [{ body: 0, link: 1, interval: { start: 4, end: 6 } }];

test.each([1, 32, 64])("%d overlapping holds of one link are read once and have only outside fades", (count): void => {
  let reads = 0;
  const holds = Array.from({ length: count }, (_, index) => ({
    body: 0, link: 1,
    get interval() {
      ++reads;
      return { start: 4 + index / count, end: 6 };
    },
  })).reverse();
  const keys = [10, 4.25, 6.125, 3.875, 0];
  const seconds = raisingSeconds(WHOLE, keys, holds, 0.25);
  assert.deepEqual(seconds, [0, 3.75, 4, 4.25, 6, 6.25, 10]);
  assert.equal(reads, count);
});

test("touching holds suppress a fade only on the same link, leaving a separate moment on another one", (): void => {
  const next = { body: 0, link: 1, interval: { start: 6, end: 7 } };
  const instant = { body: 1, link: 1, interval: { start: 6, end: 6 } };
  assert.deepEqual(raisingSeconds(WHOLE, [], [next, ...HELD], 1), [0, 3, 4, 7, 8, 10]);
  assert.deepEqual(raisingSeconds(WHOLE, [], [instant, next, ...HELD], 1), [0, 3, 4, 5, 6, 6.5, 7, 8, 10]);
});

/** The seconds beside the time in which the link is held, before it and behind it. */
function beside(keys: readonly number[], ramp: number): readonly number[] {
  const seconds: readonly number[] = raisingSeconds(WHOLE, keys, HELD, ramp);
  return [seconds[seconds.indexOf(4) - 1]!, seconds[seconds.indexOf(6) + 1]!];
}

test("an addition gives way to a held link over the time in which it grows", (): void => {
  assert.deepEqual(beside([0, 10], 0.5), [3.5, 6.5]);
});

test("one that changes faster than it grows gives way over the step between its keys", (): void => {
  const keys: readonly number[] = Array.from({ length: 41 }, (_, index) => index / 4);
  for (const ramp of [2, 0]) {
    const [before, behind] = beside(keys, ramp);
    assert.ok(nclose(before!, 3.75, 1e-12) && nclose(behind!, 6.25, 1e-12), `${before} ${behind}`);
  }
});

test("two times in which a link is held share what lies between them", (): void => {
  const seconds: readonly number[] = raisingSeconds(
    WHOLE, [0, 10], [...HELD, { body: 0, link: 1, interval: { start: 7, end: 8 } }], 3,
  );
  assert.deepEqual(seconds.filter((second) => second >= 6 && second <= 7), [6, 6.5, 7]);
});
