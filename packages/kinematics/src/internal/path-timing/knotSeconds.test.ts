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

test("a cut at which Newton steps only crawl is halved down to its width", (): void => {
  // L(t) = 1e-23 t + t^3 is almost flat at 0. The first Newton step leaves the cell, and
  // from its middle the steps shrink only by a third each, far past their cap.
  const root = 1e-7;
  const target = root * root * root + 1e-23 * root;
  const cuts = knotSeconds({ lengths: [0, target, 1], places: [0, 1, 2], pieces: [0, 1] });
  const seconds = cuts(Float64Array.of(0, 1e-23, 0, 1), 1);
  assert.equal(seconds.length, 3);
  assert.ok(Math.abs(seconds[1]! - root) <= 1e-13, `cut at ${seconds[1]}`);
});

test("solves linear and monotone cubic length cuts directly without 44-step 1e-13 bisections", (): void => {
  const cuts = knotSeconds({
    lengths: [0, 0.25, 0.75, 1],
    places: [0, 0.25, 0.75, 1],
    pieces: [0, 1, 2],
  });
  let reads: number = 0;
  const watchLaw = (raw: Float64Array) => new Proxy(raw, {
    get(target, key) {
      if (typeof key === "string" && /^[0-9]+$/.test(key)) ++reads;
      const value = Reflect.get(target, key, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });

  // Linear law L(t) = t over [0, 1] with 2 interior cuts: closed form reads <= 20 coefficients
  // (44-step bisection reads > 300).
  reads = 0;
  const lin = cuts(watchLaw(Float64Array.of(0, 1, 0, 0)), 1);
  assert.deepEqual(lin, [0, 0.25, 0.75, 1]);
  assert.ok(reads <= 30, `expected <= 30 law reads for linear cuts, got ${reads}`);

  // Monotone cubic law L(t) = 0.2*t + 0.3*t^2 + 0.5*t^3 over [0, 1]: Newton reads <= 80 coefficients
  // (44-step bisection reads > 350).
  reads = 0;
  const cubLaw = Float64Array.of(0, 0.2, 0.3, 0.5);
  const cub = cuts(watchLaw(cubLaw), 1);
  assert.equal(cub.length, 4);
  for (const [idx, target] of [[1, 0.25], [2, 0.75]] as const) {
    const t = cub[idx]!;
    const val = t * (0.2 + t * (0.3 + t * 0.5));
    assert.ok(Math.abs(val - target) < 1e-6, `cut ${idx}: ${val} vs ${target}`);
  }
  assert.ok(reads <= 90, `expected <= 90 law reads for cubic cuts, got ${reads}`);
});
