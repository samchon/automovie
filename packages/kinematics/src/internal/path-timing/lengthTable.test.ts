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
