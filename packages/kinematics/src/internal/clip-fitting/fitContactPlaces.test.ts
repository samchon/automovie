import type { IAutoMovieDirections, IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import type { IClipFrame } from "./IClipFrame";
import type { IClipTouch } from "./IClipTouch";
import { fitContactPlaces } from "./fitContactPlaces";
import { groupClipSpans } from "./groupClipSpans";
import { measureClipArrival } from "./measureClipArrival";

const during = { start: 0, end: 1 };
const touch: IClipTouch = {
  entry: {
    id: "rests", a: { type: "world" }, meet: "frames", chain: "foot", carrier: "leg",
    point: { link: "foot", at: TRIAL_ORIGIN }, support: { link: null, at: TRIAL_ORIGIN },
    stands: TRIAL_ORIGIN, when: { type: "stated", spans: [during] },
  },
  point: { link: 0, at: TRIAL_ORIGIN }, support: { link: -1, at: TRIAL_ORIGIN },
  site: "sole", link: 0, frame: TRIAL_ORIGIN, ratio: 1,
};

function fit(count: number, hold: IAutoMovieDirections) {
  const places = Float64Array.of(0, 0, 0);
  const turns = Float64Array.of(0, 0, 0, 1);
  const numbers = new Float64Array();
  const mirrors = Float64Array.of(1);
  const frames = Array.from({ length: count }, (_, index): IClipFrame => ({
    time: index / (count - 1), jumps: false, places, turns, mirrors, numbers,
  }));
  let reads = 0;
  const first = { x: -3, y: 1, z: -4 };
  const last = { x: 3, y: 3, z: 4 };
  const seen = frames.map((_, index): IAutoMovieRigidTransform => ({
    rotation: TRIAL_ORIGIN.rotation,
    get position() { ++reads; return index < count / 2 ? first : last; },
  }));
  const [answer] = fitContactPlaces([touch], [{ contact: 0, during }], frames, (_, index) => seen[index]!, [hold]);
  assert.ok(answer);
  return { answer, reads };
}

test("contact fitting visits each recorded position once and keeps the held directions", () => {
  assert.deepEqual(fitContactPlaces([], [], [], () => assert.fail(), []), []);
  for (const count of [2, 32, 64]) {
    const { answer, reads } = fit(count, {});
    assert.ok(Math.abs(answer.place.x) < 1e-12 && Math.abs(answer.place.z) < 1e-12);
    assert.ok(Math.abs(answer.place.y - 2) < 1e-12);
    assert.ok(Math.abs(answer.slide - 5) < 1e-12);
    assert.equal(answer.lift, 3);
    assert.deepEqual(answer.turn, { x: 0, y: 0, z: 0 });
    assert.equal(answer.bent, 0);
    const { answer: free, reads: freeReads } = fit(count, { x: { type: "open" }, y: { type: "rested" } });
    assert.ok(Math.abs(free.slide - 4) < 1e-12 && Math.abs(free.lift - 1) < 1e-12);
    assert.equal(reads, count);
    assert.equal(freeReads, count);
  }
});

test("a long contact keeps both extremes without spreading the recording as arguments", () => {
  const count = 131072;
  const { answer, reads } = fit(count, {});
  assert.ok(Math.abs(answer.slide - 5) < 1e-9);
  assert.equal(answer.lift, 3);
  assert.equal(reads, count);
});


test.each([32, 64])("unrelated spans in %i intervals read only their contact and the approach", (count) => {
  let reads = 0;
  const spans = Array.from({ length: count }, (_, index) => ({
    contact: 0,
    during: {
      get start() { ++reads; return 4 * index + 2; },
      end: 4 * index + 3,
    },
  }));
  const groups = groupClipSpans([touch], spans);
  assert.deepEqual(groups, spans.map((_, index) => [index]));
  assert.ok(reads <= 4 * count, String(reads));
  const row: IClipFrame = {
    time: 0, jumps: false, places: new Float64Array(3), turns: Float64Array.of(0, 0, 0, 1),
    mirrors: Float64Array.of(1), numbers: new Float64Array(),
  };
  const frames = Array.from({ length: count * 4 }, (_, time) => ({ ...row, time }));
  const asked: number[] = [];
  const places = fitContactPlaces([touch], spans, frames, (_, at) => {
    asked.push(at);
    return TRIAL_ORIGIN;
  }, [{}]);
  assert.equal(places.length, count);
  assert.deepEqual(asked, spans.flatMap(({ during: { start, end } }) => [start, end]));
  for (const { during: { start } } of spans) {
    const samples: number[] = [];
    const speed = measureClipArrival(frames, (at) => {
      samples.push(at);
      return 3 * (start - at);
    }, start);
    assert.equal(speed, 3);
    assert.deepEqual(samples, [start, start - 1, start - 2]);
  }
});

test("a bridge joins touches in the order seen from the first site on each support", () => {
  const other = { ...touch, entry: { ...touch.entry, scale: 2 } };
  const spans = [[2, 4], [6, 8], [0, 2], [4, 6], [2, 6], [10, 11]].map(([start, end], index) => ({
    contact: index === 4 ? 1 : 0,
    during: { start: start!, end: end! },
  }));
  assert.deepEqual(groupClipSpans([touch, other], spans), [[0, 2, 3, 1], [4], [5]]);
});
