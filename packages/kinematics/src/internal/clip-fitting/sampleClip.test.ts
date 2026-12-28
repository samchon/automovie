import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IWalk } from "../test/clip-fitting/IWalk";
import { mapWalk } from "../test/clip-fitting/mapWalk";
import { placeWalk } from "../test/clip-fitting/placeWalk";
import { recordWalk } from "../test/clip-fitting/recordWalk";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import type { IClipFrame } from "./IClipFrame";
import type { IClipLink } from "./IClipLink";
import type { IClipNumber } from "./IClipNumber";
import { addClipSeconds } from "./addClipSeconds";
import { measureClipRate } from "./measureClipRate";
import { measureClipTurning } from "./measureClipTurning";
import { measureFrameRate } from "./measureFrameRate";
import { sampleClip } from "./sampleClip";
import { solveSlides } from "./solveSlides";

test.each([16, 32])("rate readers reuse the same inverse across %i two-sided turns", (count) => {
  let reads = 0;
  const half = Math.SQRT1_2;
  const turns = [-1, 0, 1].map((i) => ({ x: 0, y: 0, z: i * half, w: i ? half : 1 }));
  for (let i = 0; i < count; ++i) {
    const result = measureClipTurning((j) => {
      if (j === 1) ++reads;
      return turns[j]!;
    }, 1, [{ from: 1, index: 0, seconds: -1 }, { from: 1, index: 2, seconds: 1 }]);
    assert.ok(Math.abs(result.z - Math.PI / 2) < 1e-12);
  }
  const wrapped = measureClipTurning((j) => turns[j]!, 1,
    [{ from: 2, index: 1, seconds: -1 }, { from: 1, index: 2, seconds: 1 }]);
  assert.ok(Math.abs(wrapped.z - Math.PI / 2) < 1e-12);
  assert.equal(reads, count);
});

test.each([16, 32])("sample interpolation reads only selected links among %i source frames", (count) => {
  const number: IClipNumber = {
    track: { channel: { kind: "node", node: "lamp", path: "weights" }, interpolation: "linear",
      times: [0, 1], values: [0, 1] },
    width: 1, component: 0, error: 0.001,
  };
  const observed = [];
  for (const live of [0, 1, count]) {
    const links: IClipLink[] = Array.from({ length: count }, (_, i) => ({
      id: String(i), parent: -1, used: i >= count - live, compare: TRIAL_ORIGIN.rotation,
      rest: { translation: TRIAL_ORIGIN.position, rotation: TRIAL_ORIGIN.rotation, scale: { x: 1, y: 1, z: 1 } },
      translation: null, rotation: null, scale: null,
    }));
    let unused = 0;
    let used = 0;
    const read = (time: number, jumps: boolean) => ({
      time, jumps, mirrors: new Float64Array(), numbers: Float64Array.of(time),
      turns: Float64Array.from(links.flatMap(() => [0, 0, 0, 1])),
      places: new Proxy(Float64Array.from(links.flatMap((_, i) => [i + time, 0, 0])), {
        get(target, key) {
          if (typeof key === "string" && /^\d+$/u.test(key)) {
            if (Number(key) < 3 * (count - live)) ++unused;
            else ++used;
          }
          return Reflect.get(target, key, target);
        },
      }),
    });
    const times = [0, 0.5, 1].map((time) => ({ time, jumps: false }));
    const result = sampleClip(read, links, [number], times, { distance: 0.001, angle: 0.2, time: 0.001 });
    assert.deepEqual(result.map(({ time }) => time), [0, 0.5, 1]);
    const rate = measureFrameRate(links, result, 1);
    assert.deepEqual([...rate.numbers], [1]);
    if (live) assert.deepEqual([...rate.places.slice(-3)], [1, 0, 0]);
    assert.equal(used > 0, live > 0);
    observed.push([unused, rate.places.length, rate.turning.length]);
  }
  assert.deepEqual(observed, [[0, 0, 0], [0, 3, 3], [0, 3 * count, 3 * count]]);
});

test.each([16, 32])("recording a walker shares one triangle per leg at %i instants", (count) => {
  let phases = 0;
  let names = 0;
  const leg: IWalk.ILeg = {
    id: "leg", get phase() { ++phases; return 0; }, ahead: 1, upper: 1, lower: 1,
    hip: { x: 0, y: 0, z: 0 }, sole: { x: 0, y: -0.1, z: 0 },
  };
  const walk = { speed: 0.4, period: 1, duty: 0.5, lift: 0.1, seconds: 1, legs: [leg] };
  const { clip } = recordWalk(walk, count - 1);
  const observed = phases;
  const map = mapWalk(walk, "base", 1.9, () => {
    ++names;
    return { links: ["a", "b", "c"], end: "ankle" };
  });
  assert.deepEqual(map.pairs.map(({ to }) => to), ["base", "a", "b", "c"]);
  assert.equal(map.contacts[0]!.chain, "ankle");
  for (let i = 0; i < count; ++i) {
    const { first, second } = placeWalk(walk, leg, i / (count - 1));
    for (const [j, angle] of [first, second, -first - second].entries()) {
      const radians = angle * Math.PI / 360;
      assert.deepEqual(clip.tracks[j + 1]!.values.slice(4 * i, 4 * i + 4),
        [AutoMovieGeometryMath.sin(radians), 0, 0, AutoMovieGeometryMath.cos(radians)]);
    }
  }
  assert.deepEqual([observed, names], [count, 1]);
});

test.each([16, 32])("an empty merge leaves %i ordered frames and their cut sides untouched", (count) => {
  const empty = new Float64Array();
  let visits = 0;
  const frames = Array.from({ length: count }, (_, i) => ({
    get time() { ++visits; return i > 1 ? i - 1 : i; },
    jumps: i === 1, places: empty, turns: empty, mirrors: empty, numbers: empty,
  }));
  const answer = addClipSeconds(() => assert.fail("read on empty merge"), frames, []);
  assert.equal(visits, 0);
  assert.equal(answer, frames);
  const merged = addClipSeconds((time, jumps) => ({ ...frames[0]!, time, jumps }), frames, [1, 0.5, 0.5]);
  assert.deepEqual(merged.slice(0, 5).map(({ time, jumps }) => [time, jumps]),
    [[0, false], [0.5, false], [1, true], [1, false], [2, false]]);
});

test.each([16, 32])("rate readers visit each of three rows once across %i unequal stencils", (count) => {
  const counts = [0, 1].map((width) => {
    let reads = 0;
    for (let i = 0; i < count; ++i) {
      const samples = [i, i + 1, i + 3].map((x) => Float64Array.of(3 * x * x));
      const rate = measureClipRate((k) => { ++reads; return samples[k]!; }, width,
        [{ from: 1, index: 0, seconds: -1 }, { from: 1, index: 2, seconds: 2 }]);
      assert.deepEqual([...rate], width ? [6 * (i + 1)] : []);
    }
    return reads;
  });
  assert.deepEqual(counts, [0, 3 * count]);
});

test.each([2, 4])("the slide projection reads one target for %i parallel axes", (count) => {
  let reads = 0;
  const target = { get x() { ++reads; return 1; }, y: 0, z: 0 };
  const result = solveSlides(Array.from({ length: count }, () => ({ x: 1, y: 0, z: 0 })), target);
  for (const value of result) assert.ok(Math.abs(value - 1 / count) < 1e-12);
  assert.equal(reads, 1);
  assert.deepEqual(solveSlides([{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }],
    { x: 1, y: 2, z: 3 }), [1, 2]);
});

test.each(["linear", "cubicspline"] as const)("a %s channel asks for each sample once, including a turn on either side of the middle", (interpolation) => {
  const cubic = interpolation === "cubicspline";
  const number: IClipNumber = {
    track: {
      channel: { kind: "node", node: "light", path: "weights" }, interpolation,
      times: [0, 1], values: cubic ? [1, 0, 1, 1, 0, 1] : [0, 0],
    },
    width: 1, component: 0, error: 0.001,
  };
  const reads: number[] = [];
  const empty = new Float64Array();
  const read = (time: number, jumps: boolean): IClipFrame => {
    reads.push(time);
    const value = cubic ? time * (1 - time) * (1 - 2 * time) : 0;
    return { time, jumps, numbers: Float64Array.of(value), places: empty, turns: empty, mirrors: empty };
  };
  const frames = sampleClip(read, [], [number], [{ time: 0, jumps: false }, { time: 1, jumps: false }], {
    distance: 0.002, angle: 0.2, time: 0.001,
  });
  if (!cubic) {
    assert.deepEqual(reads, [0, 1, 0.5]);
    assert.equal(frames.length, 2);
  } else {
    assert.equal(frames.find(({ time }) => time === 0.25)?.numbers[0], 0.09375);
    assert.equal(frames.find(({ time }) => time === 0.75)?.numbers[0], -0.09375);
    assert.equal(new Set(reads).size, reads.length);
    assert.ok(reads.length <= 4 * frames.length - 3);
  }
});
