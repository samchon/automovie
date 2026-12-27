import assert from "node:assert/strict";
import { test } from "vitest";

import { arrivalRates } from "./arrivalRates";

test("both ends of a paced cubic bound the possible arrival rates", () => {
  for (const time of [0.5, 1, 2]) for (const way of [1, -1]) {
    const speed = way / time;
    const limit = 3 / (time * time);
    const bounds = arrivalRates(way, time, 2 * speed, limit);
    assert.ok(bounds);
    const peak = (v: number) => Math.max(
      Math.abs(6 * way - 8 * speed * time - 2 * v * time),
      Math.abs(4 * speed * time + 4 * v * time - 6 * way),
    ) / (time * time);
    assert.ok(peak(speed) > limit);
    assert.ok(peak(0.4 * speed) < limit);
    for (const rate of bounds) assert.ok(Math.abs(peak(rate) - limit) < 1e-12);
    const [a, b] = bounds;
    assert.ok(a < 0.4 * speed && 0.4 * speed < b);
    assert.ok(peak(a - 0.001) > limit);
    assert.ok(peak(b + 0.001) > limit);
  }
});

test("rest, an impossible departure and zero duration keep their own cases", () => {
  assert.deepEqual(arrivalRates(1, 1, null, 6), [0, 3]);
  assert.equal(arrivalRates(1, 1, null, 3), null);
  assert.equal(arrivalRates(1, 1, 4, 3), null);
  assert.equal(arrivalRates(1, 0, 1, 3), null);
  assert.equal(arrivalRates(1, 1, 1, Infinity), null);
});
