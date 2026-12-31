import type { IAutoMovieResolvedPieces, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { standCurve } from "../curve-writing/standCurve";
import { acceptStaged } from "../test/acceptStaged";
import { watchHost } from "../test/watchHost";
import { correctCurve } from "./correctCurve";
import { foldCurve } from "./foldCurve";
import { foldMotion } from "./foldMotion";

test.each([1, -1])("a moving step of sign %i survives a large offset", (sign) => {
  const origin = 2 ** 42;
  const curve: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.of(0, 1, 2),
    coefficients: Float64Array.of(origin, 1, 0, 0, origin + 1 + sign, 1, 0, 0),
  };
  assert.deepEqual(foldCurve(curve), curve);
});

test.each([32, 64])("folding %i corrections copies only their spans and the gaps between them", (count) => {
  const interval = { start: 0, end: 1 };
  const curve: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.of(0, 1), coefficients: Float64Array.of(2, -1.3, 0.7, 0.25),
  };
  const piece: IAutoMovieResolvedPieces = {
    body: 0, interval, holder: -1, place: null, attitude: null, coordinates: [curve], still: Float64Array.of(2),
  };
  const changes = Array.from({ length: count }, (_, i) => {
    const span = { start: (i + 0.1) / count, end: (i + (i % 2 ? 0.8 : 1.1)) / count };
    return { ...piece, interval: span, coordinates: [standCurve("scalar", [i + 1], span)], still: Float64Array.of(0) };
  });
  for (const corrections of [changes, [...changes].reverse(), changes.map((_, i) => changes[(5 * i + 1) % count]!)]) {
    let expected = curve;
    for (const part of corrections) expected = correctCurve(expected, part.coordinates[0]!, part.interval);
    const { calls, value } = watchHost(Object.getPrototypeOf(Float64Array.prototype) as typeof Float64Array.prototype, "set", () =>
      foldMotion({ pieces: [piece], corrections, demand: null, tolerance: { angle: 1e-6, distance: 1e-6, time: 1e-6 } }));
    assert.deepEqual(acceptStaged(value)[0]!.coordinates[0], foldCurve(expected));
    const copied = calls.reduce((sum, [source]) => sum + (source instanceof Float64Array ? source.length : 0), 0);
    assert.ok(copied >= count && copied <= 48 * count, String(copied));
  }
});
