import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareCueTracks } from "./prepareCueTracks";

test("passing fronts project the opening position along the front and clamp behind it", () => {
  const front = {
    type: "passing" as const, from: { x: 1, y: 0, z: 0 }, direction: { x: 1, y: 0, z: 0 },
    speed: 2, width: 4, time: 3,
  };
  const result = prepareCueTracks({
    ahead: { ...front, at: { type: "root", entity: "actor" } },
    behind: { ...front, at: { x: -3, y: 0, z: 0 } },
    missing: { ...front, at: { type: "root", entity: "absent" } },
  }, (id) => id === "actor" ? { x: 7, y: 10, z: 0 } : undefined);
  assert.ok(!result.success);
  assert.deepEqual(result.errors[0]!.segments, ["cues", "missing", "at"]);
  assert.deepEqual(result.value?.map(({ filmSecond }) => filmSecond), [6, 7, 8, 3, 4, 5]);
});

test("a pulse window excludes its end and rejects an invalid rate even when joining", () => {
  const pulse = {
    type: "pulse" as const, key: "a", seed: "crowd", staggered: true, start: 1, end: 2,
    shared: { rate: 2, chance: 1 }, own: { minimum: 2, maximum: 4 },
  };
  const result = prepareCueTracks({
    valid: pulse, invalid: { ...pulse, own: { minimum: 0, maximum: 1 } },
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors[0]!.segments, ["cues", "invalid", "own", "minimum"]);
  assert.deepEqual(result.value?.map(({ filmSecond }) => filmSecond), [1, 1.5]);
});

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
