import assert from "node:assert/strict";
import { test } from "vitest";

import { checkRouteSpan } from "./checkRouteSpan";

test.each([0.1, 1])("a cubic crosses a thin gate away from its chord at vertical speed %d", (speed) => {
  const middle = speed * 0.025;
  const read = (second: number) => {
    const u = second / 0.1;
    const x = u * (u - 0.5) * (u - 1);
    return Math.max(0, 0.046 - x, x - 0.048, Math.abs(speed * second - middle) - 0.0001);
  };
  assert.equal(read(0.025), 0);
  for (const t of [0, 0.05, 0.1]) assert.ok(read(t) > 0);
  const calls: number[] = [];
  const check = (limit: number, shift: number) => checkRouteSpan(0, 0.1, 6, 0.0001, (t) => {
    calls.push(t);
    return read(t) + shift;
  }, limit);
  assert.equal(check(1, 0), "undecided");
  assert.deepEqual(calls.splice(0), [0.05]);
  assert.equal(check(128, 0), "missed");
  assert.deepEqual(calls.splice(0), [0.05, 0.025]);
  assert.equal(check(128, 0.4), "clear");
  assert.deepEqual(calls, [0.05]);
});
