import assert from "node:assert/strict";
import { test } from "vitest";

import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { jumpFaults } from "./jumpFaults";

test("a rate that changes within one instant jumps, and one that takes a time does not", (): void => {
  const interval = { start: 0, end: 2 };
  /** Rests until second 1, and gets a rate over a time. */
  const jumps = (length: number, rate: number) => jumpFaults([{
    body: 0, holder: -1, interval, place: null, attitude: null, still: new Float64Array(1),
    coordinates: [{
      kind: "scalar", width: 1, times: Float64Array.of(0, 1, 1 + length, 2),
      coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, rate / (2 * length), 0, (rate * length) / 2, rate, 0, 0),
    }],
  }], {
    read: (one) => one.coordinates[0]!, held: false, unit: "m/s",
    tolerance: TRIAL_SETTING.tolerance.distance, near: TRIAL_SETTING.tolerance.time,
  }, interval, () => false).faults;
  assert.deepEqual(jumps(1e-12, 1.5).map(({ worst, remains }) => [worst, remains]), [[1 + 1e-12, { value: 1.5, unit: "m/s" }]]);
  assert.deepEqual(jumps(1e-12, 1e-9), []);
  assert.deepEqual(jumps(0.125, 1.5), []);
});
