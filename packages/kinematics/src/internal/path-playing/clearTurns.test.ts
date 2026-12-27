import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsPathPlaying } from "../../services/AutoMovieKinematicsPathPlaying";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { clearTurns } from "./clearTurns";

const turning = (minimum: number): IAutoMovieStagedCurve => ({
  kind: "attitude", width: 4, times: Float64Array.of(0, 1),
  coefficients: Float64Array.of(
    0, 0, 0, 0,
    0, 0, 0, 0,
    0, -1, 3, -2,
    1, -4 * (1 - minimum), 4 * (1 - minimum), 0,
  ),
});

test("a short but nonzero quaternion retains both turns between identical end attitudes", () => {
  const minimum = 1 / 16_777_216;
  const attitude = turning(minimum);
  const split = clearTurns(attitude);
  assert.equal(split.passed, null);
  assert.equal(split.undecided, null);
  assert.ok(split.curve.times.length <= 4097);
  const played = AutoMovieKinematicsPathPlaying.play({
    attitude, heading: null, bank: null, balance: null, begin: 0,
    tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
    progress: { kind: "scalar", width: 1, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, 1, 0, 0) },
    place: { kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0) },
  });
  assert.ok(played.success);
  assert.ok(played.value.attitude);
  for (const u of [0, 0.25, 0.5 - minimum, 0.5, 0.5 + minimum, 0.75, 1]) {
    const z = u * (1 - u) * (2 * u - 1);
    const w = minimum + (1 - minimum) * (2 * u - 1) * (2 * u - 1);
    const actual = evaluateStagedCurve(played.value.attitude, u);
    assert.ok(Math.abs(actual[2]! - z) <= 1e-15);
    assert.ok(Math.abs(actual[3]! - w) <= 1e-15);
  }
});

test("a known zero and an interval that cannot be bisected have distinct findings", () => {
  const crossing = clearTurns(turning(0));
  assert.equal(crossing.passed, 0);
  assert.equal(crossing.undecided, null);
  const width = Number.EPSILON;
  const curve = turning(0.5);
  const unresolved = clearTurns({
    ...curve, times: Float64Array.of(1, 1 + width),
    coefficients: curve.coefficients.map((value, i) => {
      for (let power = 0; power < i % 4; ++power) value /= width;
      return value;
    }),
  });
  assert.equal(unresolved.passed, null);
  assert.equal(unresolved.undecided, 1);
  assert.deepEqual(unresolved.curve.times, Float64Array.of(1, 1 + width));
});
