import assert from "node:assert/strict";
import { test } from "vitest";

import { scheduleGazes } from "./scheduleGazes";

const target = { kind: "person", subject: "b", region: "face" } as const;
const span = { start: 1, end: 5, anchor: "turn", dwells: [
  { target, mean: 0.2 }, { target: { kind: "aside", directions: { left: 1 } }, mean: 0.1 },
] } as const;
const gaze = { type: "gazeAlternation", subject: "a", spans: [span] } as const;
const interval = { start: 0, end: 5 };

test("named turns retain their film times and directions when a different turn changes", () => {
  const single = scheduleGazes([gaze], interval, [], () => "same");
  const pair = scheduleGazes([{ ...gaze, spans: [{ ...span, anchor: "before", start: 0, end: 0.75 }, span] }],
    interval, [], () => "same");
  assert.ok(single.success && pair.success);
  const dwells = single.value[0]!.dwells;
  assert.deepEqual(pair.value[0]!.dwells.filter((d) => d.start >= 1), dwells);
  assert.equal(dwells[0]!.start, 1);
  assert.equal(dwells[0]!.aside, undefined);
  assert.equal(dwells[1]!.aside, "left");
  assert.equal(dwells.at(-1)!.end, 5);
  for (const [i, dwell] of dwells.entries()) {
    assert.equal(dwell.target, target);
    if (i) assert.equal(dwell.start, dwells[i - 1]!.end);
  }
});

test("gaze drivers refuse overlaps, invalid spans, absent streams and malformed unused dwells", () => {
  assert.equal(scheduleGazes([gaze, gaze], interval, [], () => 0).success, false);
  assert.equal(scheduleGazes([gaze], interval, [], () => undefined).success, false);
  for (const bad of [
    { ...span, end: 6 }, { ...span, end: 1 }, { ...span, dwells: [] },
    { ...span, dwells: [span.dwells[1]] },
    { ...span, dwells: [span.dwells[0], { target, mean: 0 }] },
    { ...span, dwells: [span.dwells[0], { target: { kind: "aside" as const, directions: { right: -1 } }, mean: 1 }] },
  ]) {
    const result = scheduleGazes([{ ...gaze, spans: [bad] }], interval, [], () => 1);
    assert.ok(!result.success);
    assert.deepEqual(result.errors[0]!.segments.slice(0, 4), ["gazes", 0, "spans", 0]);
  }
  const afterGap = scheduleGazes([{
    ...gaze,
    spans: [
      { start: 0, end: 1, dwells: [{ target, mean: 0.5 }] },
      { start: 2, end: 3, dwells: [{ target: { kind: "aside", directions: { left: 1 } }, mean: 0.5 }] },
    ],
  }], interval, [], () => 1);
  assert.equal(afterGap.success, false);
  assert.equal(afterGap.errors[0]!.termination, "invalidInput");
  assert.deepEqual(afterGap.errors[0]!.segments, ["gazes", 0, "spans", 1, "dwells", 0, "target"]);
});
