import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ITimingTrack } from "./ITimingTrack";
import { lengthPieces } from "./lengthPieces";
import { lengthTable } from "./lengthTable";
import { placeAtLength } from "./placeAtLength";

const straight = (speed: number): ITimingTrack => ({
  index: 0, along: true, knots: Float64Array.of(0, 1), cubics: new Float64Array(4),
  squares: Float64Array.of(speed * speed), speed: 3, gain: 1, braking: 1, jerk: Infinity,
});

test("each whole length and its halves take one quadrature each", (): void => {
  const first = straight(1);
  let reads: number = 0;
  const track = { ...first, get squares() {
    ++reads;
    return first.squares;
  } };
  const table = lengthTable(track, 0, 1);
  assert.equal(reads, 12);
  assert.deepEqual(table, { places: [0, 0.5, 1], lengths: [0, 0.5, 1], pieces: [0, 0] });
  const other = straight(2);
  const edited = lengthTable(other, 0, 1);
  for (const length of [1, 0.5, 0.5 + Number.EPSILON, 0.5 - Number.EPSILON, 0.5, 0.25, 0.25, 0, -1, 2]) {
    assert.deepEqual(placeAtLength(track, table, length), [Math.min(1, Math.max(0, length)), 0]);
    assert.deepEqual(placeAtLength(other, edited, length), [Math.min(1, Math.max(0, length / 2)), 0]);
  }
});

test("each subdivision reuses its parent integral and the inverse reads only its own half", () => {
  const squares = Float64Array.of(1);
  let visits = 0;
  // The integrand is sqrt(1 + u*u), the arc length of (u, u*u/2).
  const track = {
    ...straight(1), cubics: Float64Array.of(0, 0.5, 0, 0),
    get squares() { ++visits; return squares; },
  };
  const table = lengthTable(track, 0, 1);
  const subdivisions = table.pieces.length / 2;
  assert.ok(subdivisions > 1);
  assert.equal(visits, 4 * (4 * subdivisions - 1));
  assert.equal(table.places.length + table.lengths.length + table.pieces.length, 6 * subdivisions + 2);
  assert.ok(Math.abs(table.lengths.at(-1)! - 1.147793574696319) < 1e-9);
  const first = visits;
  for (const [i, length] of table.lengths.entries())
    assert.deepEqual(placeAtLength(track, table, length), [table.places[i], 0]);
  assert.equal(visits, first);
  const other = lengthTable(track, 0, 1);
  assert.equal(visits, 2 * first);
  assert.deepEqual(table, other);
  assert.notEqual(table.lengths, other.lengths);
  const half = lengthTable(track, 0.5, 1);
  assert.deepEqual(placeAtLength(track, half, -1), [0.5, 0]);
  assert.deepEqual(placeAtLength(track, half, 2), [1, 0]);
});

test("two consecutive cubics share one inverse at their common end", (): void => {
  const track = straight(1);
  const table = lengthTable(track, 0, 1);
  let visits: number = 0;
  const law = { times: [0, 0.25, 1], coefficients: [0, 1, 0, 0, 0.25, 1, 0, 0] };
  const result = lengthPieces(track, { ...table, get places() {
    ++visits;
    return table.places;
  } }, {
    speed: 3, speedTrack: 0, gain: 1, gainTrack: 0, braking: 1, brakingTrack: 0, jerk: Infinity, jerkTrack: 0,
  }, law);
  assert.equal(visits, 3);
  assert.deepEqual(result, { success: true, value: law });
});

test("placeAtLength reuses the low, high and last actual residuals at identical arguments", (): void => {
  const squares = Float64Array.of(1);
  let visits: number = 0;
  const track: ITimingTrack = {
    ...straight(1),
    cubics: Float64Array.of(0, 0.5, 0, 0),
    get squares() {
      ++visits;
      return squares;
    },
  };
  const table = lengthTable(track, 0, 1);
  visits = 0;
  const target: number = 0.6;
  const [place, piece] = placeAtLength(track, table, target);
  assert.equal(piece, 0);
  // Exact inverse of 0.5*(u*sqrt(1+u*u) + ln(u + sqrt(1+u*u))) = 0.6.
  const root: number = Math.sqrt(1 + place * place);
  const actual: number = 0.5 * (place * root + AutoMovieGeometryMath.log(place + root));
  assert.ok(Math.abs(actual - target) < 1e-12);
  // Reusing low, high and last actual residual saves 12 slope reads vs 41 without reuse.
  assert.ok(visits <= 29, `expected <= 29 slope reads, got ${visits}`);
});

test("a scalar cubic builds its length table without halvings and inverts by Newton in three coefficient reads", (): void => {
  for (const count of [4, 8]) {
    const knots = Float64Array.from({ length: count + 1 }, (_, i) => i * 0.5);
    // Piece 0 has zero initial slope (u^3); subsequent pieces are strictly rising cubics.
    const rawCubics = new Float64Array(4 * count);
    for (let p = 0; p < count; ++p) {
      const at = 4 * p;
      rawCubics[at] = p;
      rawCubics[at + 1] = p === 0 ? 0 : 0.4 + 0.1 * p;
      rawCubics[at + 2] = p === 0 ? 0 : 0.3;
      rawCubics[at + 3] = 1.2;
    }
    let reads = 0;
    const cubics = new Proxy(rawCubics, {
      get(array, key) {
        if (typeof key === "string" && /^[0-9]+$/.test(key)) ++reads;
        return Reflect.get(array, key, array);
      },
    });
    const track: ITimingTrack = {
      index: 0,
      along: false,
      knots,
      cubics,
      squares: new Float64Array(0),
      speed: 10,
      gain: 10,
      braking: 10,
      jerk: Infinity,
    };
    const table = lengthTable(track, 0, knots[count]!);
    assert.equal(table.pieces.length, count);
    assert.equal(reads, 3 * count);

    const total = table.lengths[count]!;
    for (const share of [0, 0.01, 0.25, 0.5, 0.87, 1]) {
      const target = share * total;
      reads = 0;
      const [place, piece] = placeAtLength(track, table, target);
      if (share > 0 && share < 1) assert.equal(reads, 3);
      else assert.equal(reads, 0);
      const u = place - knots[piece]!;
      const at = 4 * piece;
      const length = table.lengths[piece]! +
        u * (rawCubics[at + 1]! + u * (rawCubics[at + 2]! + u * rawCubics[at + 3]!));
      assert.ok(Math.abs(length - target) <= 1e-13, `residual ${length - target} at share ${share}`);
    }
  }
});

test("lengthTable and placeAtLength stop subdividing and iterating at a caller length tolerance", (): void => {
  const squares = Float64Array.of(1);
  let visits: number = 0;
  const track: ITimingTrack = {
    ...straight(1),
    cubics: Float64Array.of(0, 0.5, 0, 0),
    get squares() {
      ++visits;
      return squares;
    },
  };
  const fine = lengthTable(track, 0, 1);
  const fineVisits = visits;
  visits = 0;
  const coarse = lengthTable(track, 0, 1, 1e-4);
  const coarseVisits = visits;
  assert.ok(Math.abs(coarse.lengths.at(-1)! - fine.lengths.at(-1)!) <= 1e-4);
  assert.ok(
    coarseVisits < fineVisits,
    `expected caller-tolerance table (${coarseVisits}) to use fewer quadratures than default (${fineVisits})`,
  );

  visits = 0;
  const [place] = placeAtLength(track, coarse, 0.6, 1e-4);
  const root: number = Math.sqrt(1 + place * place);
  const actual: number = 0.5 * (place * root + AutoMovieGeometryMath.log(place + root));
  assert.ok(Math.abs(actual - 0.6) <= 1e-4, `residual ${actual - 0.6}`);
  assert.ok(visits <= 20, `expected <= 20 slope reads at 1e-4 tolerance, got ${visits}`);

  // #7794: lengthPieces threads a common call-wide placeTolerance into placeAtLength,
  // preserving seam continuity across unequal adjacent cells (including small h) and finite jerk
  // while strictly reducing inverse quadrature reads on the same prebuilt table.
  const total: number = coarse.lengths.at(-1)!;
  const midLen: number = 0.9 * total;
  const h1: number = 0.95;
  const h2: number = 0.05;
  const rateMid: number = (total - midLen) / h2;
  const c1 = new Float64Array(4);
  const c2 = new Float64Array(4);
  const writeHermite = (out: Float64Array, h: number, y0: number, v0: number, y1: number, v1: number): void => {
    const dy = y1 - y0;
    out[0] = y0;
    out[1] = v0;
    out[2] = (3 * dy - h * (2 * v0 + v1)) / (h * h);
    out[3] = (h * (v0 + v1) - 2 * dy) / (h * h * h);
  };
  writeHermite(c1, h1, 0, 0, midLen, rateMid);
  writeHermite(c2, h2, midLen, rateMid, total, 0);
  const law = {
    times: [0, h1, h1 + h2],
    coefficients: [...c1, ...c2],
  };
  const limits = {
    speed: 4 * total,
    gain: 80 * total,
    braking: 80 * total,
    jerk: 5000 * total,
    speedTrack: 0,
    gainTrack: 0,
    brakingTrack: 0,
    jerkTrack: 0,
  };
  visits = 0;
  const exact = lengthPieces(track, coarse, limits, law, 0);
  const exactVisits = visits;
  visits = 0;
  const budgeted = lengthPieces(track, coarse, limits, law, 1e-3);
  const budgetedVisits = visits;
  assert.equal(exact.success, true);
  assert.equal(budgeted.success, true);
  assert.ok(
    budgetedVisits < exactVisits,
    `expected budgeted lengthPieces (${budgetedVisits}) to use fewer inverse reads than exact (${exactVisits})`,
  );
  assert.ok(Math.abs(budgeted.value.times.at(-1)! - 1) <= 1e-12);
  // Smooth seam across the unequal-duration boundary at h1 = 0.95: left value/rate match right value/rate.
  const seamIndex = budgeted.value.times.findIndex((t) => Math.abs(t - h1) <= 1e-9);
  assert.ok(seamIndex > 0 && seamIndex + 1 < budgeted.value.times.length, "expected seam knot at h1");
  const leftSpan = budgeted.value.times[seamIndex]! - budgeted.value.times[seamIndex - 1]!;
  const lb = 4 * (seamIndex - 1);
  const rb = 4 * seamIndex;
  const leftVal = budgeted.value.coefficients[lb]! + leftSpan * (budgeted.value.coefficients[lb + 1]! + leftSpan * (budgeted.value.coefficients[lb + 2]! + leftSpan * budgeted.value.coefficients[lb + 3]!));
  const leftRate = budgeted.value.coefficients[lb + 1]! + leftSpan * (2 * budgeted.value.coefficients[lb + 2]! + 3 * leftSpan * budgeted.value.coefficients[lb + 3]!);
  assert.ok(Math.abs(leftVal - budgeted.value.coefficients[rb]!) <= 1e-12, "seam value continuity");
  assert.ok(Math.abs(leftRate - budgeted.value.coefficients[rb + 1]!) <= 1e-9, "seam rate continuity");
});
