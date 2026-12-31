import type { IAutoMovieMotionInterval, IAutoMovieResolvedFrame, IAutoMovieResolvedPieces, IAutoMovieStagedCurve } from "@automovie/interface";
import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import { GROUND_RIG } from "../test/GROUND_RIG";
import { relateBodies } from "../test/relateBodies";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { changesDuring } from "./changesDuring";
import { changesDuringFrom } from "./changesDuringFrom";
import { listMovementParts } from "./listMovementParts";

describe("Pieces needed to check support", (): void => {
  test("one selection covers each body, its holders and all intervals in either order", (): void => {
    const counts = [];
    for (const count of [4, 8]) for (const held of [false, true]) for (const reverse of [false, true]) {
      const frame = (body: number): IAutoMovieResolvedFrame => ({
        type: "fixed", body, link: 0, site: -1, transform: TRIAL_ORIGIN,
      });
      const { staging } = relateBodies({
        bodies: ["base", "carried", "elsewhere"].map((id) => ({ id, rig: GROUND_RIG })),
        end: count, relations: held ? [{ id: "stands", a: frame(0), b: frame(1), lead: 1 }] : [],
      });
      let bodies = 0;
      let intervals = 0;
      const pieces: IAutoMovieResolvedPieces[] = [];
      const indices = Array.from({ length: count }, (_, i) => i);
      for (const i of indices) for (const body of [0, 1, 2]) {
        const interval = { start: i, end: i + 1 };
        const x = body === 0 ? Math.floor(i / 2) : 0;
        const moves = body === 0 && i % 2 === 1;
        const place = body === 2
          ? standCurve("place", [0, 0, 0], { start: i + 0.5, end: i + 1 })
          : lineCurve("place", i, i + 1, [x, 0, 0], [moves ? x + 1 : x, 0, 0]);
        pieces.push({
          get body() { ++bodies; return body; },
          get interval() { ++intervals; return interval; },
          place, holder: held && body === 1 ? 0 : -1,
          attitude: standCurve("attitude", [0, 0, 0, 1], interval),
          coordinates: [], still: new Float64Array(0),
        });
      }
      if (reverse) pieces.reverse();
      const parts = listMovementParts(staging, pieces, Int32Array.of(1), [], { start: 0, end: count });
      assert.deepEqual(parts, indices.map((start) => ({ start, end: start + 1, still: !held || start % 2 === 0 })));
      counts.push({ count, held, reverse, bodies, intervals, rows: pieces.length, selected: held ? count * 2 : count });
    }
    assert.ok(counts.every(({ bodies, intervals, rows, selected }) =>
      bodies <= rows && intervals <= selected), JSON.stringify(counts));
  });

  test.each([1, 2])("the outgoing hold changes a stationary curve only across the end of %i passes", (count) => {
    const placed = {
      ...standCurve("place", [0, 1, 0], { start: 0, end: 0.5 }),
      ...(count === 1 ? {} : { repeats: { count, rise: new Float64Array(3) } }),
    };
    const shifted = { ...placed, terminal: Float64Array.of(0.25, 1, 0) };
    const cut = count / 2;
    const cursors = new Int32Array(1);
    for (const [start, end, expected] of [[0, cut, false], [0, 2, true], [cut, 2, false]] as const) {
      assert.equal(changesDuring(shifted, { start, end }), expected);
      assert.equal(changesDuringFrom(shifted, start, end, cursors, 0), expected);
      assert.equal(changesDuring({ ...placed, terminal: Float64Array.of(0, 1, 0) }, { start, end }), false);
    }
  });

  test("a partial phase preserves external, repeated and parted knots even at a shared boundary", (): void => {
    const { staging } = relateBodies({ bodies: [{ rig: GROUND_RIG }], end: 4, relations: [] });
    const interval = { start: 0, end: 4 };
    const attitude = standCurve("attitude", [0, 0, 0, 1], interval);
    const piece: IAutoMovieResolvedPieces = {
      body: 0, holder: -1, interval, place: standCurve("place", [0, 0, 0], interval),
      attitude, coordinates: [], still: new Float64Array(0),
      parted: [{ link: 0, attitude, place: lineCurve("place", 1.5, 2, [0, 0, 0], [1, 0, 0]) }],
    };
    const extra = {
      ...standCurve("scalar", [0], { start: 0, end: 1 }),
      repeats: { count: 4, rise: Float64Array.of(0) },
    };
    assert.deepEqual(listMovementParts(staging, [piece], Int32Array.of(0), [extra], { start: 1, end: 3.5 }), [
      { start: 1, end: 1.5, still: true }, { start: 1.5, end: 2, still: false },
      { start: 2, end: 3, still: true }, { start: 3, end: 3.5, still: true },
    ]);
  });

  test("changesDuring matches full-scan parity at cuts, outside bounds, reversed spans and repeats, and scales O(1) per piece", (): void => {
    const ROUNDING: number = AutoMovieGeometryMath.pow(2, -40);
    const referenceFullScan = (
      { times, coefficients, width, repeats }: IAutoMovieStagedCurve,
      { start, end }: IAutoMovieMotionInterval,
    ): boolean => {
      if (repeats?.rise.some((rise) => rise !== 0)) return true;
      const last: number = times.length - 2;
      for (let c: number = 0; c < width; ++c) {
        let least: number = Infinity;
        let greatest: number = -Infinity;
        for (let piece: number = 0; piece <= last; ++piece) {
          const begin: number = times[piece]!;
          const length: number = times[piece + 1]! - begin;
          if (!repeats && ((piece < last && begin + length <= start) || (piece > 0 && begin >= end)))
            continue;
          const from: number = repeats ? 0 : Math.min(length, Math.max(0, start - begin));
          const to: number = repeats ? length : Math.min(length, Math.max(from, end - begin));
          const range = AutoMovieGeometryCubicPieceOperations.cubicRange(coefficients, 4 * (width * piece + c), from, to);
          least = Math.min(least, range.least);
          greatest = Math.max(greatest, range.greatest);
        }
        if (greatest - least > ROUNDING * Math.max(1, Math.abs(least), Math.abs(greatest)))
          return true;
      }
      return false;
    };

    const makePiecewise = (piecesCount: number, movingPieces: ReadonlySet<number>): IAutoMovieStagedCurve => {
      const times = Float64Array.from({ length: piecesCount + 1 }, (_, i) => i);
      const coefficients = new Float64Array(4 * 3 * piecesCount);
      for (let p: number = 0; p < piecesCount; ++p) {
        const slope = movingPieces.has(p) ? 1 : 0;
        coefficients[4 * (3 * p) + 1] = slope;
        coefficients[4 * (3 * p + 1)] = 5;
        coefficients[4 * (3 * p + 2)] = -3;
      }
      return { kind: "place", width: 3, times, coefficients };
    };

    const curve = makePiecewise(16, new Set([3, 10]));
    const intervals: readonly IAutoMovieMotionInterval[] = [
      { start: -5, end: -1 }, { start: -1, end: 0 }, { start: 0, end: 0 },
      { start: 0, end: 1 }, { start: 2, end: 3 }, { start: 3, end: 3 },
      { start: 3, end: 4 }, { start: 3.2, end: 3.8 }, { start: 2.5, end: 3.5 },
      { start: 5, end: 9 }, { start: 9, end: 11 }, { start: 15, end: 16 },
      { start: 16, end: 20 }, { start: 20, end: 25 }, { start: 8, end: 2 },
      { start: 20, end: -5 },
    ];
    for (const iv of intervals)
      assert.equal(changesDuring(curve, iv), referenceFullScan(curve, iv), JSON.stringify(iv));

    // Repeating curves: zero rise still, zero rise moving, non-zero rise always true.
    const stillRepeat: IAutoMovieStagedCurve = {
      ...makePiecewise(4, new Set()),
      repeats: { count: 3, rise: Float64Array.of(0, 0, 0) },
    };
    const movingRepeat: IAutoMovieStagedCurve = {
      ...makePiecewise(4, new Set([2])),
      repeats: { count: 3, rise: Float64Array.of(0, 0, 0) },
    };
    const risingRepeat: IAutoMovieStagedCurve = {
      ...makePiecewise(4, new Set()),
      repeats: { count: 3, rise: Float64Array.of(0, 1, 0) },
    };
    for (const rep of [stillRepeat, movingRepeat, risingRepeat])
      for (const iv of [{ start: 0, end: 0.5 }, { start: 5, end: 6 }])
        assert.equal(changesDuring(rep, iv), referenceFullScan(rep, iv));

    // Work-count check: listMovementParts over N=64 vs 2N=128 sequential subintervals scales linearly (O(N), not O(N^2)).
    const measureCoeffReads = (n: number, movingSet: ReadonlySet<number>): { reads: number; parts: ReturnType<typeof listMovementParts> } => {
      const { staging } = relateBodies({ bodies: [{ rig: GROUND_RIG }], end: n, relations: [] });
      const rawPlace = makePiecewise(n, movingSet);
      let coeffReads: number = 0;
      const spiedPlace: IAutoMovieStagedCurve = {
        ...rawPlace,
        coefficients: new Proxy(rawPlace.coefficients, {
          get(target, prop) {
            if (typeof prop === "string" && /^\d+$/.test(prop)) ++coeffReads;
            const v = Reflect.get(target, prop, target);
            return typeof v === "function" ? v.bind(target) : v;
          },
        }),
      };
      const piece: IAutoMovieResolvedPieces = {
        body: 0, holder: -1, interval: { start: 0, end: n },
        place: spiedPlace,
        attitude: standCurve("attitude", [0, 0, 0, 1], { start: 0, end: n }),
        coordinates: [], still: new Float64Array(0),
      };
      const parts = listMovementParts(staging, [piece], Int32Array.of(0), [], { start: 0, end: n });
      return { reads: coeffReads, parts };
    };
    const r64 = measureCoeffReads(64, new Set());
    const r128 = measureCoeffReads(128, new Set());
    assert.equal(r64.parts.length, 64);
    assert.equal(r128.parts.length, 128);
    assert.ok(r64.parts.every((p) => p.still));
    assert.ok(r128.parts.every((p) => p.still));
    // Linear O(N) scaling: 128 subintervals reads ~2x (not 4x) as many coefficients as 64.
    assert.ok(r128.reads <= r64.reads * 2.2, `r64=${r64.reads}, r128=${r128.reads}`);

    // Edit/restore/fresh parity: flipping piece 17 to moving updates only interval [17, 18]; restoring matches fresh.
    const edited = measureCoeffReads(64, new Set([17])).parts;
    assert.equal(edited[17]!.still, false);
    assert.ok(edited.every((p, idx) => (idx === 17 ? !p.still : p.still)));
    const restored = measureCoeffReads(64, new Set()).parts;
    assert.deepEqual(restored, r64.parts);
  });
});
