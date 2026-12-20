import { nclose } from "@automovie/config";
import type { IAutoMovieMotionHumanPhases as Phases } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePhaseClock } from "./preparePhaseClock";

test("pace affects holds but leaves pins, action tempo and fixed spans intact", () => {
  const result: ReturnType<typeof preparePhaseClock> = preparePhaseClock({
    manner: { pace: 2 }, names: { hold: ["grip", "rest"], end: "out" },
    phases: [
      { name: "hold", length: 2, still: true, event: false },
      { name: "travel", length: { type: "at", time: 3 } },
      { name: "flight", length: 2, fixed: true },
      { name: "contact", length: { type: "action-tempo", seconds: 4 } },
    ],
  }, { start: 2, tempo: 0.5 });
  assert.ok(result.success && nclose(result.value.seconds, 7, 0));
  assert.deepEqual(result.value.events.map((row) => row.name),
    ["start", "travel", "flight", "contact", "end", "out"]);
  assert.deepEqual(result.value.instants.map((row) => row.filmSecond), [0, 0, 0, 0, 1, 3, 5, 7, 7]);
});

test("absolute beats and a closing interval stay on the same film clock", () => {
  const result: ReturnType<typeof preparePhaseClock> = preparePhaseClock({
    phases: [
      { name: "back", length: { type: "film", time: 2 } },
      { name: "lead", length: { type: "beat", count: 3, index: 1, lead: 0.5,
        source: { type: "cues", entity: "band", mode: "regularized" } } },
      { name: "follow", length: { type: "beat", count: 3, index: 3,
        source: { type: "cues", entity: "band" } } },
    ],
  }, { start: 3, beats: () => [4, 5, 8] });
  assert.ok(result.success);
  assert.deepEqual(result.value.instants.map((row) => row.filmSecond), [0, 0, 0, 2, 8]);
});

test("split caps and whole shares operate on settled durations", () => {
  const of: Phases.Length = { type: "parameter", name: "seconds" };
  const spec: Phases.Length = { type: "split", of, lead: 3, most: 0.5, take: "lead" };
  const result: ReturnType<typeof preparePhaseClock> = preparePhaseClock({ phases: [
    { name: "a", length: spec },
    { name: "b", length: { ...spec, take: "rest" } },
    { name: "c", length: { type: "part", of, share: 1.5 } },
  ] }, { start: 0, parameters: { seconds: 4 } });
  assert.ok(result.success);
  assert.deepEqual(result.value.instants.map((row) => row.filmSecond), [0, 0, 2, 4, 10]);
  assert.ok(!preparePhaseClock({ phases: [{ name: "a", length: { ...spec, exact: true } }] },
    { start: 0, parameters: { seconds: 4 } }).success);
});

test("a missing law, backward pin or duplicate alias cannot publish a phase clock", () => {
  for (const length of [
    { type: "transport", reach: 1 },
    { type: "at", time: 0 },
    { type: "paced", amount: 1, pace: { amount: Infinity, seconds: 1 } },
    { type: "part", of: { type: "film", time: 3 }, share: 1 },
  ] satisfies Phases.Length[]) {
    const result: ReturnType<typeof preparePhaseClock> = preparePhaseClock({
      phases: [{ name: "a", length: 1 }, { name: "b", length }],
    }, { start: 0 });
    assert.ok(!result.success);
    assert.equal(result.errors[0]!.kind, length.type === "transport" ? "service" : "timing");
  }
  assert.ok(!preparePhaseClock({ phases: [{ name: "b", length: 1 }], names: { b: "start" } },
    { start: 0 }).success);
  for (const length of [Number.MIN_VALUE, -Number.MIN_VALUE])
    assert.ok(!preparePhaseClock({ phases: [{ name: "a", length }], manner: { pace: 2 } },
      { start: 0 }).success);
});

test("agreement caps compare original spans independent of cumulative rounding", () => {
  const result = preparePhaseClock({ phases: [
    { name: "open", length: 0.1 },
    { name: "settle", length: 0.2 },
  ] }, { start: 0 });
  assert.ok(result.success);
  assert.deepEqual(result.value.spans, [0.1, 0.2]);
  assert.ok(result.value.seconds - result.value.spans[0]! > result.value.spans[1]!);
});
