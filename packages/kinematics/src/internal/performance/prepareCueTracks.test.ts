import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareCueTracks } from "./prepareCueTracks";

test("a failed wave retains only the ordered prefix with the offending authored distance", () => {
  const wave = prepareCueTracks({ hall: { type: "sectionWave", wave: {
    type: "metres", distances: [0, 4, 2], start: 1, speed: 2,
  } } });
  assert.ok(!wave.success);
  assert.deepEqual(wave.errors[0]!.segments, ["cues", "hall", "wave", "distances", 2]);
  assert.deepEqual(wave.value?.map((row) => row.filmSecond), [1, 3]);
});

test("an invalid line emits no partial line, and overlapping cautions retain earlier orders", () => {
  const speech = prepareCueTracks({ voice: { type: "dialogue", lines: [
    { id: "first", start: 0, end: 1 }, { id: "second", start: 1, end: 2, phrases: [2.5] },
  ] } });
  assert.ok(!speech.success);
  assert.deepEqual(speech.value?.map((row) => row.event), ["lineStart", "first/lineStart", "lineEnd", "first/lineEnd"]);
  const order = prepareCueTracks({ band: { type: "orders", orders: [
    { word: "march", time: 2 }, { word: "halt", time: 3, caution: 1.5 },
  ] } });
  assert.ok(!order.success);
  assert.deepEqual(order.value?.map((row) => row.event), ["march"]);
});

test("meter-one events are ordered at equal instants", () => {
  const beat = prepareCueTracks({ click: { type: "beats", beats: { count: 1, bpm: Number.MIN_VALUE, meter: 1 } } });
  assert.ok(beat.success);
  assert.deepEqual(beat.value.map((row) => row.event), ["downbeat", "beat"]);
});

test("a beat grid refuses the first unrepresentable interval before emitting its downbeat", () => {
  const result = prepareCueTracks({ click: { type: "beats", beats: {
    start: 2 ** 53, count: 3, meter: 1, bpm: 60,
  } } });
  assert.ok(!result.success);
  assert.deepEqual(result.errors[0]!.segments, ["cues", "click", "beats", "bpm"]);
  assert.deepEqual(result.value?.map((cue) => cue.event), ["downbeat", "beat"]);
});
