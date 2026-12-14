
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { findVehicleStretchesAbove } from "./findVehicleStretchesAbove";

describe("findVehicleStretchesAbove", () => {
  test("returns the stretches between crossings where the function is at or above zero", () => {
    // cos is non-negative on [0, pi/2] and [3pi/2, 5].
    const stretches = findVehicleStretchesAbove(Math.cos, [0, 1, 2, 3, 4, 5]);
    assert.equal(stretches.length, 2);
    assert.equal(stretches[0]!.start, 0);
    assert.ok(Math.abs(stretches[0]!.end - Math.PI / 2) <= 1e-15);
    assert.ok(Math.abs(stretches[1]!.start - (3 * Math.PI) / 2) <= 1e-14);
    assert.equal(stretches[1]!.end, 5);
  });

  test("covers the whole grid when the function never dips, and nothing when it never rises", () => {
    assert.deepEqual(findVehicleStretchesAbove((): number => 1, [0, 2, 4]), [{ start: 0, end: 4 }]);
    assert.deepEqual(findVehicleStretchesAbove((): number => -1, [0, 2, 4]), []);
  });

  test("returns the interval on the positive side of both crossings", () => {
    const signal = (seconds: number): number =>
      (seconds - 1.5) * (4.5 - seconds);
    const edges = [0, 2, 4, 6];
    const stretches = findVehicleStretchesAbove(signal, edges);
    assert.equal(stretches.length, 1);
    assert.equal(stretches[0]!.start, 1.5);
    // The falling crossing is bracketed within a binary64 step of 4.5 s.
    assert.ok(Math.abs(stretches[0]!.end - 4.5) <= 1e-15);
    assert.deepEqual(findVehicleStretchesAbove(() => -1, edges), []);
    assert.deepEqual(findVehicleStretchesAbove(() => 0, edges), [
      { start: 0, end: 6 },
    ]);
  });
});
