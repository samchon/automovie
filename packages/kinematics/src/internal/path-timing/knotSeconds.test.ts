import assert from "node:assert/strict";
import { test } from "vitest";

import { knotSeconds } from "./knotSeconds";
import { lengthPieces } from "./lengthPieces";

test("only inner knots split a cell, in table order and once per time", (): void => {
  const cuts = (lengths: number[]) => knotSeconds({
    lengths, places: lengths.map((_, i) => i), pieces: lengths.slice(1).map((_, i) => i),
  });
  const ordered = cuts([0, 1, 1, 1 + Number.EPSILON, 2, 3, 4]);
  const law = Float64Array.of(0, 1, 0, 0);
  const all = ordered(law, 3);
  assert.equal(all.length, 4);
  all.forEach((at, i) => assert.ok(Math.abs(at - i) < 3e-13));
  assert.deepEqual(ordered(Float64Array.of(1, 1, 0, 0), 1), [0, 1]);
  assert.deepEqual(cuts([0, 2, 1, 3])(law, 3), [0, all[2], 3]);
});

test.each([16, 32])("one straight piece has one boundary search for %d cells", (cells): void => {
  const times = Array.from({ length: cells + 1 }, (_, i) => i / cells);
  const law = { times, coefficients: times.slice(0, -1).flatMap((at) => [at, 1, 0, 0]) };
  const places = Array.from({ length: 8 * cells + 1 }, (_, i) => i / (8 * cells));
  const pieces = places.slice(1).map(() => 0);
  let visits = 0;
  // The second entry is interior to the first cell. No inverse reads it.
  Object.defineProperty(pieces, 1, { get: (): number => { ++visits; return 0; } });
  const limits = { speed: 3, gain: 1, braking: 1, jerk: Infinity };
  const result = lengthPieces({
    ...limits, index: 0, along: true, knots: Float64Array.of(0, 1),
    cubics: new Float64Array(4), squares: Float64Array.of(1),
  }, { places, lengths: places, pieces }, {
    ...limits, speedTrack: 0, gainTrack: 0, brakingTrack: 0, jerkTrack: 0,
  }, law);
  assert.deepEqual(result, { success: true, value: law });
  assert.equal(visits, 1);
});
