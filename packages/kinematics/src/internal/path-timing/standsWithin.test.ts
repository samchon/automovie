import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingTrack } from "./ITimingTrack";
import { findStand } from "./findStand";
import { lengthPieces } from "./lengthPieces";
import { lengthTable } from "./lengthTable";
import { standsWithin } from "./standsWithin";
import { timingCells } from "./timingCells";

function watchTyped<T extends Float64Array>(
  raw: T,
  onRead: () => void,
  onSlice?: () => void,
): T {
  return new Proxy(raw, {
    get(target, key) {
      if (key === "slice" && onSlice !== undefined) onSlice();
      if (typeof key === "string" && /^[0-9]+$/.test(key)) onRead();
      const value = Reflect.get(target, key, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
}

describe("A25 standsWithin closed-form quartic minimum", (): void => {
  test.each([32, 64])("checks each of %i moving quartics once before locating a stand", (count) => {
    let reads = 0;
    const squares = new Float64Array(count + 1).fill(0.05765625 + 1e-8);
    const cubics = new Float64Array(4 * squares.length);
    for (let i = 0; i < squares.length; ++i)
      cubics.set([-0.2175, 0.7075, -1, 0.5], 4 * i);
    const track: ITimingTrack = {
      index: 0, along: true, speed: 10, gain: 10, braking: 10, jerk: Infinity,
      knots: Float64Array.from({ length: count + 2 }, (_, i) => i),
      squares: watchTyped(squares, () => { ++reads; }),
      cubics,
    };
    assert.equal(findStand(track), null);
    assert.equal(reads, count + 1);
    // On a boundary the preceding sixteenth contains the stand too.
    for (const [at, sixteenth] of [[1 / 3, 5], [0.75, 11], [1, 15]] as const) {
      squares[count] = at * at;
      cubics.set([-at, 0.5, 0, 0], 4 * count);
      assert.equal(findStand(track), count + sixteenth / 16);
    }
    squares[count] = 0.0256;
    cubics.set([-0.128, 0.48, -0.8, 0.5], 4 * count);
    assert.equal(findStand(track), count + 6 / 16);
  });

  test("detects interior zeros and positive near-zeros in O(1) reads without depth-30 recursion", (): void => {
    const makeCurved = (s0: number, k0: number, k1: number, k2: number, k3: number) => {
      let reads: number = 0;
      const track: ITimingTrack = {
        index: 0,
        along: true,
        knots: Float64Array.of(0, 1),
        squares: watchTyped(Float64Array.of(s0), () => { ++reads; }),
        cubics: watchTyped(Float64Array.of(k0, k1, k2, k3), () => { ++reads; }),
        speed: 10,
        gain: 10,
        braking: 10,
        jerk: Infinity,
      };
      return { track, reads: () => reads, reset: () => { reads = 0; } };
    };

    // S(u) = (u - 0.5)^2 = 0.25 + 2u(-0.5 + 0.5u): exact zero at u = 0.5.
    const zero = makeCurved(0.25, -0.5, 0.5, 0, 0);
    assert.equal(standsWithin(zero.track, 0, 0, 1), true);
    assert.ok(zero.reads() <= 10, `expected <= 10 reads for interior zero, got ${zero.reads()}`);

    // S(u) = (u - 0.5)^2 + 1e-10: strictly positive near-zero minimum at u = 0.5.
    const nearZero = makeCurved(0.25 + 1e-10, -0.5, 0.5, 0, 0);
    assert.equal(standsWithin(nearZero.track, 0, 0, 1), false);
    assert.ok(nearZero.reads() <= 10, `expected <= 10 reads for near-zero positive, got ${nearZero.reads()}`);

    // S(u) = (u - 1/3)^2: float64 Horner rounding around 1/3 must still detect zero.
    const third = makeCurved(1 / 9, -1 / 3, 0.5, 0, 0);
    assert.equal(standsWithin(third.track, 0, 0, 1), true);
    assert.ok(third.reads() <= 10, `expected <= 10 reads for 1/3 zero, got ${third.reads()}`);

    // Genuine quartic: S(u) = ((u - 0.25)^2 + 0.04) * (u - 0.75)^2.
    // Expand: (u^2 - 0.5u + 0.1025)(u^2 - 1.5u + 0.5625)
    //   = 0.05765625 - 0.435u + 1.415u^2 - 2u^3 + u^4
    //   = s0 + 2(k0 u + k1 u^2 + k2 u^3 + k3 u^4)
    const quarticZero = makeCurved(0.05765625, -0.2175, 0.7075, -1, 0.5);
    assert.equal(standsWithin(quarticZero.track, 0, 0, 1), true);
    assert.equal(standsWithin(quarticZero.track, 0, 0, 0.5), false);
    assert.ok(quarticZero.reads() <= 20, `expected <= 20 reads for quartic, got ${quarticZero.reads()}`);
    assert.notEqual(findStand(quarticZero.track), null);

    // Strictly positive quartic: S(u) + 1e-8.
    const quarticPos = makeCurved(0.05765625 + 1e-8, -0.2175, 0.7075, -1, 0.5);
    assert.equal(standsWithin(quarticPos.track, 0, 0, 1), false);
    assert.ok(quarticPos.reads() <= 10, `expected <= 10 reads for positive quartic, got ${quarticPos.reads()}`);
    assert.equal(findStand(quarticPos.track), null);

    // Quartic with inflection zero: S(u) = (u - 0.4)^4.
    //   = 0.0256 - 0.256u + 0.96u^2 - 1.6u^3 + u^4
    const flatZero = makeCurved(0.0256, -0.128, 0.48, -0.8, 0.5);
    assert.equal(standsWithin(flatZero.track, 0, 0, 1), true);
    assert.ok(flatZero.reads() <= 10, `expected <= 10 reads for quartic flat zero, got ${flatZero.reads()}`);

    // Scalar track (along = false): exact quadratic derivative minimum.
    let scalarReads: number = 0;
    const scalarTrack: ITimingTrack = {
      index: 0,
      along: false,
      knots: Float64Array.of(0, 1),
      squares: new Float64Array(0),
      // p(u) = (u - 0.5)^3 / 3 => p'(u) = (u - 0.5)^2 >= 0 with zero at 0.5.
      cubics: watchTyped(Float64Array.of(0, 0.25, -0.5, 1 / 3), () => { ++scalarReads; }),
      speed: 10,
      gain: 10,
      braking: 10,
      jerk: Infinity,
    };
    assert.equal(standsWithin(scalarTrack, 0, 0, 1), true);
    assert.ok(scalarReads <= 10, `expected <= 10 reads for scalar zero, got ${scalarReads}`);
  });
});

test("a stand at which Newton steps only crawl is still found", (): void => {
  // h(u) = S'(u) / 2 = u^3 + c u - (r^3 + c r) with a tiny c is almost flat at 0, so the
  // first Newton step leaves the piece and the next ones shrink by only a third. S(u) is
  // its integral twice, with S(r) = 0 at the only minimum.
  const r = 1e-7;
  const c = 1e-23;
  const track = (square: number): ITimingTrack => ({
    index: 0,
    along: true,
    knots: Float64Array.of(0, 1),
    squares: Float64Array.of(square),
    cubics: Float64Array.of(-(r * r * r + c * r), c / 2, 0, 0.25),
    speed: 10,
    gain: 10,
    braking: 10,
    jerk: Infinity,
  });
  const standing = 1.5 * r * r * r * r + c * r * r;
  assert.equal(standsWithin(track(standing), 0, 0, 1), true);
  // Twice that square keeps the slope above zero everywhere.
  assert.equal(standsWithin(track(2 * standing), 0, 0, 1), false);
});

describe("A17 + H2 timingCells linear walk and cubic Newton cuts", (): void => {
  test("walks knots and pieces linearly without slicing coefficients or O(n*m) scans", (): void => {
    const count: number = 64;
    let knotReads: number = 0;
    let coeffSlices: number = 0;
    const rawKnots = Float64Array.from({ length: count + 1 }, (_, i) => i / count);
    const track: ITimingTrack = {
      index: 0,
      along: true,
      knots: watchTyped(rawKnots, () => { ++knotReads; }),
      cubics: new Float64Array(4 * count),
      squares: Float64Array.from({ length: count }, () => 1),
      speed: 10,
      gain: 10,
      braking: 10,
      jerk: Infinity,
    };
    // Build 64 strictly rising cubic pieces spanning [0, 1] whose boundaries interleave track knots.
    const pieceTimes: number[] = [0];
    const pieceCoeffs: number[] = [];
    for (let i: number = 0; i < count; ++i) {
      const a: number = i / count;
      const b: number = (i + 1) / count;
      const span: number = b - a;
      pieceTimes.push(b);
      // Monotone cubic from a to b over [0, span]: a + 0.5*t + (0.5/span^2)*t^3.
      pieceCoeffs.push(a, 0.5, 0, 0.5 / (span * span));
    }
    const pieces: ITimingPieces = {
      times: pieceTimes,
      coefficients: new Proxy(pieceCoeffs, {
        get(target, key, receiver) {
          if (key === "slice") ++coeffSlices;
          return Reflect.get(target, key, receiver);
        },
      }),
    };
    const cells = timingCells(pieces, track);
    assert.equal(cells.length, count);
    assert.equal(coeffSlices, 0, `expected 0 coefficient slice calls, got ${coeffSlices}`);
    assert.ok(knotReads <= 4 * count + 20, `expected linear knot reads <= ${4 * count + 20}, got ${knotReads}`);

    // Now interleave knots inside cubic pieces (shifted by half a step) to verify exact crossing roots.
    const shiftedKnots = Float64Array.from({ length: count }, (_, i) => (i === 0 ? 0 : i === count - 1 ? 1 : (i - 0.5) / (count - 1)));
    let shiftedReads: number = 0;
    const shiftedTrack: ITimingTrack = {
      ...track,
      knots: watchTyped(shiftedKnots, () => { ++shiftedReads; }),
      cubics: new Float64Array(4 * (count - 1)),
      squares: Float64Array.from({ length: count - 1 }, () => 1),
    };
    const shiftedCells = timingCells(pieces, shiftedTrack);
    assert.ok(shiftedCells.length > count);
    assert.ok(shiftedReads <= 5 * count + 20, `expected linear shifted knot reads <= ${5 * count + 20}, got ${shiftedReads}`);
    for (const cell of shiftedCells) {
      const c = Float64Array.from(pieceCoeffs.slice(4 * cell.piece, 4 * cell.piece + 4));
      const midPlace = AutoMovieGeometryCubicPieceOperations.cubicValue(c, 0, (cell.from + cell.to) / 2);
      assert.ok(midPlace >= shiftedKnots[cell.part]! - 1e-12 && midPlace <= shiftedKnots[cell.part + 1]! + 1e-12);
    }
  });
});

describe("A26 lengthPieces bounded subdivision", (): void => {
  test("stops stalling near-singular slope early instead of exhausting depth-20 subdivisions", (): void => {
    // S(u) = 1e-24 + u^2: slope dips to 1e-12 right at u = 0, stalling once inside SHORT_PIECE.
    const track: ITimingTrack = {
      index: 0,
      along: true,
      knots: Float64Array.of(0, 1),
      squares: Float64Array.of(1e-24),
      cubics: Float64Array.of(0, 0.5, 0, 0),
      speed: 1,
      gain: 1,
      braking: 1,
      jerk: Infinity,
    };
    const table = lengthTable(track, 0, 1, 1e-5);
    const total: number = table.lengths[table.lengths.length - 1]!;
    const law: ITimingPieces = {
      times: [0, 1],
      coefficients: [0, total, 0, 0],
    };
    let inverseReads: number = 0;
    const countedTable = {
      ...table,
      get places() {
        ++inverseReads;
        return table.places;
      },
    };
    const res = lengthPieces(
      track,
      countedTable,
      { speed: 1, speedTrack: 0, gain: 1, gainTrack: 0, braking: 1, brakingTrack: 0, jerk: Infinity, jerkTrack: 0 },
      law,
      1e-3,
    );
    assert.equal(res.success, false);
    // Without stall guard, depth=20 requires 22+ inverse lookups on [0, 1]; stall guard stops by depth 17 (<= 19).
    assert.ok(inverseReads <= 19, `expected stall-guarded inverse lookups <= 19, got ${inverseReads}`);
  });
});
