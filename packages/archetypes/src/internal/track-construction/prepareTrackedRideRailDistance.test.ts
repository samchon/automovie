import assert from "node:assert/strict";
import { test } from "vitest";
import { prepareTrackedRideRailDistance } from "./prepareTrackedRideRailDistance";

// Ten metres in two seconds, a two-second dwell, then ten more in one second.
const RAIL = prepareTrackedRideRailDistance([
  { time: 0, distance: 0 },
  { time: 2, distance: 10 },
  { time: 4, distance: 10 },
  { time: 5, distance: 20 },
]);

test("returns each key's distance at its time and interpolates linearly between keys", (): void => {
  for (const [time, distance] of [
    [0, 0],
    [1, 5],
    [2, 10],
    [3, 10],
    [4, 10],
    [4.5, 15],
    [5, 20],
  ] satisfies [number, number][])
    assert.equal(RAIL(time), distance, `${time} s`);
});

// Work-count guard after SciPy's derived evaluation counts: a sample bisects
// the key times, at most ceil(log2(n + 1)) probes plus the bracket's own four
// reads, and reads at most three distances, so the work grows with the log of
// the schedule; preparing reads no key.
test("bisects the key times per sample with work that grows by the log of the schedule", (): void => {
  for (const n of [4, 257]) {
    const reads = { time: 0, distance: 0 };
    // Keys a second apart at quadratic distances, so each interval has its own speed.
    const keys = Array.from({ length: n }, (_unused: unknown, k: number) => ({
      get time(): number {
        ++reads.time;
        return k;
      },
      get distance(): number {
        ++reads.distance;
        return (k * k) / 4;
      },
    }));
    const rail: (t: number) => number = prepareTrackedRideRailDistance(keys);
    assert.deepEqual(reads, { time: 0, distance: 0 });
    const bound: number = Math.ceil(Math.log2(n + 1)) + 4;
    const times: readonly number[] = [n / 2 + 0.25, 0, n - 1, -3, 1.5, n + 2, n - 1.75, 2, 0.5];
    for (const t of [...times, ...[...times].reverse()]) {
      const before = { ...reads };
      const distance: number = rail(t);
      assert.ok(reads.time - before.time <= bound, `${n} keys at ${t}: ${reads.time - before.time} times`);
      assert.ok(reads.distance - before.distance <= 3, `${n} keys at ${t}`);
      const clamped: number = Math.max(0, Math.min(n - 1, t));
      const k: number = Math.min(n - 2, Math.floor(clamped));
      const expected: number = (k * k) / 4 + (clamped - k) * (((k + 1) * (k + 1) - k * k) / 4);
      assert.ok(Math.abs(distance - expected) <= 1e-9, `${n} keys at ${t}`);
    }
  }
});

test("holds the first distance before the schedule and the last after it", (): void => {
  assert.equal(RAIL(-1), 0);
  assert.equal(RAIL(9), 20);
});
