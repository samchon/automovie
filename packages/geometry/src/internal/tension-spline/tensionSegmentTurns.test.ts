import assert from "node:assert/strict";
import { test } from "vitest";

import { tensionSegmentTurns } from "./tensionSegmentTurns";

test("a cubic turns where its slope is zero", (): void => {
  // t - 20 t (1 - t) falls until 1/2 - 1/40.
  const [turn, ...others] = tensionSegmentTurns(1, 1, 40, 40, 0);
  assert.ok(Math.abs(turn! - 0.475) <= 1e-15);
  assert.equal(others.length, 0);
  // (t - 1/4) (t - 3/4) t rises, falls and rises: slope 3 t^2 - 2 t + 3/16, second derivative 6 t - 2.
  const both: number[] = tensionSegmentTurns(1, 3 / 16, -2, 4, 0).sort((a, b) => a - b);
  assert.equal(both.length, 2);
  for (const t of both) assert.ok(Math.abs(3 * t * t - 2 * t + 3 / 16) <= 1e-15);
});

test("a segment under tension turns where its slope is zero", (): void => {
  for (const tension of [1e-3, 0.5, 2, 20, 64]) {
    // With one second derivative m at both ends the slope is 1 + m / T sinh(T (t - 1/2)) / cosh(T / 2).
    const m: number = 40 * Math.max(1, tension);
    const wanted: number = 0.5 - Math.asinh((tension * Math.cosh(tension / 2)) / m) / tension;
    const turns: number[] = tensionSegmentTurns(1, 1, m, m, tension);
    assert.equal(turns.length, 1);
    assert.ok(Math.abs(turns[0]! - wanted) <= 1e-9, `tension ${tension}`);
  }
});

test("a segment that only rises turns nowhere", (): void => {
  assert.deepEqual(tensionSegmentTurns(1, 1, 0, 0, 0), []);
  assert.deepEqual(tensionSegmentTurns(1, 1, 0.5, 0.5, 2), []);
  assert.deepEqual(tensionSegmentTurns(1, 0, 0, 0, 2), []);
});
