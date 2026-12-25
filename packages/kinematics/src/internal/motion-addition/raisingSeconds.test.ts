import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { raisingSeconds } from "./raisingSeconds";

const WHOLE = { start: 0, end: 10 };
const HELD = [{ body: 0, link: 1, interval: { start: 4, end: 6 } }];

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
