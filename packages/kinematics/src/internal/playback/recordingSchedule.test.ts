import assert from "node:assert/strict";
import { test } from "vitest";

import { recordingSchedule } from "./recordingSchedule";

test("a cut keeps both ends of a short contact between frames and merges shared handoffs", () => {
  const reader = {
    interval: { start: 0.25, end: 0.75 }, actions: [], events: [], custody: [],
    contacts: [
      { start: 0, end: 0.3125 },
      { start: 0.3125, end: 0.375 },
      { start: 0.625, end: 1 },
    ],
    footfalls: [{ filmSecond: 0.375 }],
  };
  assert.deepEqual(recordingSchedule(reader, { numerator: 2, denominator: 1 })?.filmSeconds,
    [0.25, 0.3125, 0.375, 0.5, 0.625, 0.75]);
});

test("recording retains both off-grid endpoints and the intervening film grid exactly once", () => {
  const reader = { interval: { start: 0.3, end: 1.2 }, actions: [], events: [], custody: [] };
  assert.deepEqual(recordingSchedule(reader, { numerator: 2, denominator: 1 })?.filmSeconds, [0.3, 0.5, 1, 1.2]);
  assert.equal(recordingSchedule(reader, { numerator: 0, denominator: 1 }), null);
  assert.equal(recordingSchedule({ ...reader, interval: { start: 2 ** 51, end: 2 ** 51 + 2 } },
    { numerator: 3, denominator: 1 }), null);
  assert.deepEqual(recordingSchedule({ ...reader, interval: { start: 1, end: 1 } },
    { numerator: 24, denominator: 1 })?.filmSeconds, [1]);
});

test("a sparse film rate keeps native integration steps, touchdown and exact window limits", () => {
  const reader = { interval: { start: 0, end: 1 }, actions: [], events: [], custody: [],
    footfalls: [{ filmSecond: 0.5 }], simulations: [
      { duration: 0.5, window: { kind: "simulated", start: 0.125, end: 0.625, step: 0.25 } },
      { duration: 0.2, window: { kind: "kinematic", start: 0.7, end: 0.9 } },
    ] } as const;
  const rate = { numerator: 1, denominator: 1 };
  assert.deepEqual(recordingSchedule(reader, rate)?.filmSeconds, [0, 0.125, 0.375, 0.5, 0.625, 1]);
  assert.deepEqual(recordingSchedule({ ...reader, interval: { start: 0.3, end: 0.6 } }, rate)?.filmSeconds,
    [0.3, 0.375, 0.5, 0.6]);
});
