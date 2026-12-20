import assert from "node:assert/strict";
import { test } from "vitest";

import { recordingSchedule } from "./recordingSchedule";

test("recording retains both off-grid endpoints and the intervening film grid exactly once", () => {
  const reader = { interval: { start: 0.3, end: 1.2 }, actions: [], events: [], custody: [] };
  assert.deepEqual(recordingSchedule(reader, { numerator: 2, denominator: 1 })?.filmSeconds, [0.3, 0.5, 1, 1.2]);
  assert.equal(recordingSchedule(reader, { numerator: 0, denominator: 1 }), null);
  assert.equal(recordingSchedule({ ...reader, interval: { start: 2 ** 51, end: 2 ** 51 + 2 } },
    { numerator: 3, denominator: 1 }), null);
  assert.deepEqual(recordingSchedule({ ...reader, interval: { start: 1, end: 1 } },
    { numerator: 24, denominator: 1 })?.filmSeconds, [1]);
});
