import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { hurriedRows } from "../moment-times/hurriedRows";
import { clearTurns } from "../path-playing/clearTurns";
import { findFrameAxes } from "../path-playing/findFrameAxes";
import { brakeCurve } from "./brakeCurve";
import { distinctSeconds } from "./distinctSeconds";
import { fadeCandidates } from "./fadeCandidates";
import { fadeSecond } from "./fadeSecond";

/** One straight unit of progress per second, with the upright frame at every knot. */
function courses(count: number) {
  const times = Float64Array.from({ length: count + 1 }, (_, i) => i);
  const attitude: IAutoMovieStagedCurve = {
    kind: "attitude", width: 4, times,
    coefficients: Float64Array.from({ length: 16 * count }, (_, i) => i % 16 === 12 ? 1 : 0),
  };
  const place: IAutoMovieStagedCurve = {
    kind: "place", width: 3, times,
    coefficients: Float64Array.from({ length: 12 * count }, (_, i) =>
      i % 12 === 0 ? i / 12 : i % 12 === 1 ? 1 : 0),
  };
  const scalar: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times,
    coefficients: Float64Array.from({ length: 4 * count }, (_, i) =>
      i % 4 === 0 ? i / 4 : i % 4 === 1 ? 1 : 0),
  };
  return { attitude, place, scalar };
}

/** Count numeric index reads and method lookups on one local Float64Array without mutating any global. */
function observeBuffer(buffer: Float64Array): {
  readonly view: Float64Array;
  readonly counts: { indexReads: number; sliceReads: number };
} {
  const counts = { indexReads: 0, sliceReads: 0 };
  const view = new Proxy(buffer, {
    get(target, key) {
      if (key === "slice") ++counts.sliceReads;
      else if (typeof key === "string" && /^\d+$/u.test(key)) ++counts.indexReads;
      const value = Reflect.get(target, key, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
  return { view, counts };
}

describe("Work needed by a stated course", () => {
  test.each([8, 16])("%i upright pieces need no restart or copied output", (count) => {
    const { attitude } = courses(count);
    const observed = observeBuffer(attitude.coefficients);
    const wrapped: IAutoMovieStagedCurve = { ...attitude, coefficients: observed.view };
    const cleared = clearTurns(wrapped);
    assert.equal(cleared.curve, wrapped);
    assert.equal(cleared.passed, null);
    assert.equal(cleared.undecided, null);
    assert.equal(observed.counts.sliceReads, 0);
  });

  test.each([8, 16])("%i level pieces need only the first moving frame", (count) => {
    const { place, attitude } = courses(count);
    let speeds = 0;
    let frames = 0;
    const axes = findFrameAxes(
      { ...place, get coefficients() { ++speeds; return place.coefficients; } },
      { ...attitude, get coefficients() { ++frames; return attitude.coefficients; } },
      0,
    );
    assert.deepEqual(axes, { forward: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 } });
    assert.ok(speeds <= 9 * count);
    assert.equal(frames, 1);
  });

  test.each([8, 16])("%i equal acceleration lines read each piece twice (18 coefficient reads per piece) and emit O(1) candidate spans", (count) => {
    const { scalar } = courses(count);
    const observed = observeBuffer(scalar.coefficients);
    const back = fadeSecond(
      { ...scalar, coefficients: observed.view },
      0, { value: 1, rate: 0 }, 6, 0.25, count,
    );
    assert.ok(Math.abs(back - 1) < 1e-12);
    // Exact operation accounting: fadeSecond evaluates curveState at both ends of each of the `count`
    // pieces (9 coefficient reads per curveState: 4 value + 3 rate + 2 acceleration = 18 * count).
    assert.equal(observed.counts.indexReads, 18 * count);

    // Direct structural seam proof (zero global hooks, zero production counters):
    // N contiguous equal-acceleration lines merge to one constant-acceleration segment and emit
    // O(1) candidate spans (independent of count), using closed-form linear/quadratic roots.
    const equalLines = Array.from({ length: count }, (_, i) => ({
      start: i, end: i + 1, from: 0, to: 0,
    }));
    const equalSpans = fadeCandidates(equalLines, 1, 0, 6, 0.25, count);
    assert.ok(equalSpans.length <= 10, `expected O(1) <= 10 candidate spans for ${count} equal lines, got ${equalSpans.length}`);

    // Positive control: alternating acceleration jumps at interior knots cannot merge, emit >= 2 * count
    // candidate spans, and shift the fade second accurately.
    const jumpedLines = Array.from({ length: count }, (_, i) => ({
      start: i, end: i + 1, from: i % 2 === 0 ? 3 : -3, to: i % 2 === 0 ? 3 : -3,
    }));
    const jumpedSpans = fadeCandidates(jumpedLines, 1, 0, 6, 0.25, count);
    assert.ok(jumpedSpans.length >= 2 * count, `expected >= ${2 * count} spans on jumped lines, got ${jumpedSpans.length}`);

    const jumped: IAutoMovieStagedCurve = {
      ...scalar,
      coefficients: Float64Array.from(scalar.coefficients, (value, idx) =>
        idx % 4 === 2 ? (Math.floor(idx / 4) % 2 === 0 ? 1.5 : -1.5) : value),
    };
    const jumpedBack = fadeSecond(jumped, 0, { value: 1, rate: 0 }, 6, 0.25, count);
    assert.ok(jumpedBack > back && jumpedBack <= count);
  });

  test.each([8, 16])("%i increasing seconds preserve order without extra input reads", (count) => {
    let reads = 0;
    const sorted = Array.from({ length: count }, (_, i) => i);
    const iterable: Iterable<number> = {
      *[Symbol.iterator]() {
        for (const value of sorted) {
          ++reads;
          yield value;
        }
      },
    };
    const actual = distinctSeconds(iterable);
    assert.equal(reads, count);
    assert.deepEqual(actual, sorted);
    assert.deepEqual(distinctSeconds([2, 2 + Number.EPSILON, 0, 3, 1, 1.01], 0.02), [0, 1, 2, 3]);
    // Order-dependent tolerance semantics: earlier kept instant takes precedence over later neighbors on both sides.
    assert.deepEqual(distinctSeconds([2.008, 2, 2.016], 0.01), [2.008]);
    assert.deepEqual(distinctSeconds([2, 2.008, 2.016], 0.01), [2, 2.016]);
  });

  test.each([8, 16])("braking after %i pieces reads each piece once, skips sharpest scan on zero-room exits and bounds output bytes", (count) => {
    const { scalar } = courses(count);
    scalar.coefficients[2] = 1;
    const args = { curve: scalar, second: count, until: count + 1, soon: count + 1 };
    // Isolate setup reads (readStagedCurve at `second` with explicit `sharpest: 2`, skipping sharpestUntil).
    const setupObs = observeBuffer(scalar.coefficients);
    const expected = brakeCurve({ ...args, curve: { ...scalar, coefficients: setupObs.view }, sharpest: 2 });
    const totalObs = observeBuffer(scalar.coefficients);
    const actual = brakeCurve({ ...args, curve: { ...scalar, coefficients: totalObs.view }, sharpest: null });
    assert.deepEqual(actual, expected);
    assert.ok(actual !== null);
    assert.equal(actual.times.buffer.byteLength, 16);
    assert.equal(actual.coefficients.buffer.byteLength, 32);
    // Exact operation accounting: sharpestUntil reads coefficients[at + 2] and coefficients[at + 3]
    // once per piece (2 * count); pre-23dc26a606 two-endpoint loop read both endpoints (4 * count).
    const sharpestReads = totalObs.counts.indexReads - setupObs.counts.indexReads;
    assert.equal(sharpestReads, 2 * count);

    // Zero-duration exit (`until <= second`) must skip both endpoint read and sharpestUntil scan (0 reads).
    const zeroSpanObs = observeBuffer(scalar.coefficients);
    assert.equal(
      brakeCurve({ ...args, curve: { ...scalar, coefficients: zeroSpanObs.view }, until: count, sharpest: null }),
      null,
    );
    assert.equal(zeroSpanObs.counts.indexReads, 0, "until <= second must skip all curve coefficient reads");

    // Zero-room exit at range wall must skip sharpestUntil scan (0 sharpest reads beyond endpoint setup).
    const wallObs = observeBuffer(scalar.coefficients);
    assert.equal(
      brakeCurve({
        ...args,
        curve: { ...scalar, coefficients: wallObs.view },
        range: [0, count],
        sharpest: null,
      }),
      null,
    );
    assert.equal(
      wallObs.counts.indexReads - setupObs.counts.indexReads,
      0,
      "zero room against range boundary must skip sharpestUntil scan",
    );
  });

  test.each([8, 16])("%i spoken durations need no pair keys without a hurried row", (count) => {
    const seconds = Float64Array.from({ length: count + 1 }, (_, i) => i);
    let reads = 0;
    const rows = Array.from({ length: count }, (_, duration) => ({
      duration, get from() { ++reads; return duration; }, to: duration + 1,
      least: 0, most: 1, own: true, layer: 1, wish: 1, target: 1, weight: 1,
    }));
    assert.deepEqual(hurriedRows(rows, seconds, 0), new Int32Array());
    assert.equal(reads, 0);
    const bound = { ...rows[0]!, duration: count, layer: 3, least: 1, most: 2 };
    assert.deepEqual(hurriedRows([bound, ...rows], seconds, 0), new Int32Array());
    assert.deepEqual(hurriedRows([bound, ...rows.slice(1)], seconds, 0), Int32Array.of(count));
  });
});
