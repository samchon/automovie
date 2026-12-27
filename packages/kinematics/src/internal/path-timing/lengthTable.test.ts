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
