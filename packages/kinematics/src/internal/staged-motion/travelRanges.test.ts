import assert from "node:assert/strict";
import { test } from "vitest";

import { raiseBoom } from "../test/raiseBoom";
import type { ICurveTrack } from "./ICurveTrack";
import type { ITravelBody } from "./ITravelBody";
import { bendLink } from "./bendLink";
import { bendLinks } from "./bendLinks";
import { rangeBound } from "./rangeBound";
import { trackCurve } from "./trackCurve";
import { trackSpan } from "./trackSpan";
import { varyLink } from "./varyLink";

test.each([32, 64])("a pair of %i stretches costs two reads and keeps maxima separate from sums", (count) => {
  for (const sumFirst of [true, false]) {
    const track = trackCurve({
      kind: "scalar", width: 1, times: Float64Array.from({ length: count + 1 }, (_, i) => i),
      coefficients: new Float64Array(4 * count),
    }, { start: 0, end: count });
    let reads = 0;
    const row = new Proxy(Float64Array.from({ length: count }, (_, i) => i + 1), {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(target, key, target);
      },
    });
    const ask = (sum: boolean) => rangeBound(track, row, 0, 2, sum);
    const first = ask(sumFirst);
    const cold = reads;
    const second = ask(!sumFirst);
    const [total, peak] = sumFirst ? [first, second] : [second, first];
    assert.ok(total >= 3 && total <= 3 + 1e-15 && peak === 2, JSON.stringify({ total, peak, cold }));
    for (let i = 0; i < count; ++i) {
      assert.equal(ask(false), peak);
      assert.equal(ask(true), total);
    }
    assert.equal(cold, 2);
    assert.ok(reads <= 4, String(reads));
  }
});

test.each([16, 32])("staggered clocks share both ranks over %i stretches after repeated seeks", (count) => {
  const grids = new Map<string, Pick<ICurveTrack, "knots" | "span">>();
  let reads = 0;
  const tracks = Array.from({ length: count }, (_, i) => {
    const times = Float64Array.from({ length: count + 1 }, (_, j) =>
      j === 0 || j === count || j % 4 === 0 ? j : j + i / count);
    const track = trackCurve({
      kind: "scalar", width: 1, times, coefficients: new Float64Array(4 * count),
    }, { start: 0, end: count }, grids);
    const knots = new Proxy(track.knots, {
      get(target, key) {
        if (typeof key === "string" && /^[0-9]+$/u.test(key)) ++reads;
        return Reflect.get(target, key, target);
      },
    });
    return { ...track, knots, times };
  });
  assert.equal(grids.size, count);
  const ask = (from: number, to: number): void => {
    for (const track of tracks) {
      const { first, last } = trackSpan(track, from, to);
      let start = 0;
      let end = 0;
      for (let i = 1; i < count; ++i) {
        if (track.times[i]! <= from) start = i;
        if (track.times[i]! < to) end = i;
      }
      assert.deepEqual([first, last], [start, end]);
    }
  };
  ask(2, 3);
  assert.ok(reads <= 2 * count * Math.ceil(Math.log2(count)));
  for (let i = 0; i < 4 * count; ++i) ask(i % count, i % count + 1);
  assert.ok(reads <= 16 * count * count, String(reads));
  const warmed = reads;
  for (let i = count - 1; i >= 0; --i) {
    ask(i, i);
    ask(i + i / count, i + 1);
  }
  assert.ok(reads - warmed <= 4 * count * count, String(reads - warmed));
});

test.each([16, 32])("a common clock shares both endpoint searches across %i tracks", (count) => {
  const { staging, pieces } = raiseBoom(30);
  const entry = pieces[1]!;
  const interval = { start: 0, end: count };
  const place = trackCurve({
    kind: "place", width: 3, times: Float64Array.from({ length: count + 1 }, (_, i) => i),
    coefficients: Float64Array.from({ length: 12 * count }, (_, i) => i % 12 === 1 ? i : 0),
  }, interval);
  let reads = 0;
  const knots = new Proxy(place.knots, {
    get(target, key) {
      if (typeof key === "string" && /^[0-9]+$/u.test(key)) ++reads;
      return Reflect.get(target, key, target);
    },
  });
  const rig = { ...staging.bodies[1]!.rig, links: staging.bodies[1]!.rig.links.slice(0, 1) };
  const bodies: ITravelBody[] = Array.from({ length: count }, (_, first) => ({
    rig, first,
    curves: { ...entry, place: entry.place!, attitude: entry.attitude!, carrier: -1, link: -1 },
    place: { ...place, knots },
    attitude: trackCurve(entry.attitude!, interval),
    coordinates: [], parted: new Map(),
  }));
  const out = new Float64Array(4 * count);
  for (const from of [3, 7, 1, 0]) {
    bendLinks(bodies, from, from + 1, out);
    for (let i = 0; i < count; ++i)
      assert.equal(out[4 * i], 12 * from + 1);
  }
  assert.ok(reads <= 8 * Math.ceil(Math.log2(count)), String(reads));
});

test.each([32, 64])("overlapping travel queries reuse rate extrema across %i stretches", (count) => {
  const { staging, pieces } = raiseBoom(30);
  const entry = pieces[1]!;
  const interval = { start: 0, end: count };
  const times = Float64Array.from({ length: count + 1 }, (_, i) => i);
  const place = trackCurve({
    kind: "place", width: 3, times,
    coefficients: Float64Array.from(Array.from({ length: count }, (_, i) =>
      [0, 0, i === count / 2 ? 9 : 1, 0, 0, 0, 0, 0, 0, 0, 0, 0]).flat()),
  }, interval);
  let reads = 0;
  const counted = (raw: Float64Array) => new Proxy(raw, {
    get(target, key) {
      if (typeof key === "string" && /^[0-9]+$/u.test(key)) ++reads;
      return Reflect.get(target, key, target);
    },
  });
  const body: ITravelBody = {
    rig: staging.bodies[1]!.rig,
    curves: { ...entry, place: entry.place!, attitude: entry.attitude!, carrier: -1, link: -1 },
    first: 0,
    place: { ...place, maxRate1: counted(place.maxRate1), maxRate2: counted(place.maxRate2) },
    attitude: trackCurve(entry.attitude!, interval),
    coordinates: [], parted: new Map(),
  };
  const out = new Float64Array(4);
  for (let i = 0; i < count; ++i) {
    const start = i % (count / 4);
    const end = count - start;
    bendLink(body, 0, start, end, out);
    assert.deepEqual([...out], [18, 18, 0, 0]);
  }
  assert.ok(reads <= 8 * count, String(reads));
  for (let left = 0; left < count; ++left)
    for (let right = left + 1; right <= count; ++right) {
      const peak = left <= count / 2 && count / 2 < right;
      bendLink(body, 0, left, right, out);
      assert.equal(out[0], peak ? 18 : 2);
      assert.equal(out[1], peak ? 18 : 2);
      varyLink(body, 0, left, right, out);
      const expected = right - left + (peak ? 8 : 0);
      assert.ok(out[0]! >= expected && out[0]! <= expected + 1e-9);
    }
});
