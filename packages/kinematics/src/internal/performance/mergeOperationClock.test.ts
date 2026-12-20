import assert from "node:assert/strict";
import { test } from "vitest";

import { mergeOperationClock } from "./mergeOperationClock";

const start = { name: "start", filmSecond: 0 };
const arrival = { name: "arrive", filmSecond: 1 };
const end = { name: "end", filmSecond: 1.5 };
const phases = { seconds: 1.5, spans: [1, 0.5], instants: [start, arrival, end], events: [start, arrival] };
const lift = { name: "lift", filmSecond: 0.5 };
const touchdown = { name: "touchdown", filmSecond: 1 };
const operation = { seconds: 1.5, anchors: { lift: 0.5, arrive: 1, touchdown: 1 }, events: [lift, touchdown] };

test("operation observations survive phase suppression and retain coincident names", () => {
  const clock = mergeOperationClock(phases, operation, true);
  assert.ok(clock.success);
  assert.deepEqual(clock.value.instants, [start, lift, arrival, touchdown, end]);
  assert.deepEqual(clock.value.events, [lift, touchdown]);
  assert.deepEqual(mergeOperationClock(phases, operation, false).value?.events, [start, lift, arrival, touchdown]);
  assert.deepEqual(phases.instants, [start, arrival, end]);
});

test("a phase cannot relocate an authored landing or stretch a physical clock", () => {
  assert.equal(mergeOperationClock(phases, { ...operation, anchors: { arrive: 1.1 } }, false).success, false);
  assert.equal(mergeOperationClock(phases, { ...operation, seconds: 2 }, true).success, false);
});
