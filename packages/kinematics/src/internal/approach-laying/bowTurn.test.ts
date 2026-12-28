import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath } from "@automovie/geometry";

import { bowTurn } from "./bowTurn";
import { placeStep } from "./placeStep";
import { prepareUnitStep } from "./prepareUnitStep";
import { sumTerms } from "./sumTerms";

test("the bow of a quarter turn keeps its rate and its acceleration through every inner second", (): void => {
  const half: number = Math.sqrt(0.5);
  const from: Float64Array = Float64Array.of(0, 0, 0, 1);
  const to: Float64Array = Float64Array.of(0, 0, half, half);
  const way: Float64Array = to.map((value, c) => value - from[c]!);
  const terms = [{ times: Float64Array.of(0, 2), coefficients: Float64Array.of(0, 0.5, 0, 0), sizes: way }];
  const tolerance: number = AutoMovieGeometryMath.radians(0.5) / 2;
  const bows = bowTurn(terms, 0, 2, from, to, tolerance);
  assert.equal(bows.length, 2);
  for (const { times, coefficients } of bows) {
    const pieces: number = times.length - 1;
    for (let piece: number = 0; piece < pieces; ++piece) {
      const h: number = times[piece + 1]! - times[piece]!;
      const [a, b, c, d] = coefficients.subarray(4 * piece, 4 * piece + 4) as unknown as readonly [number, number, number, number];
      const end: readonly number[] = [a + h * (b + h * (c + h * d)), b + h * (2 * c + 3 * h * d), c + 3 * h * d];
      // The rates of both ends are 0 and those between are chosen so that the acceleration does not jump.
      const next: readonly number[] = piece + 1 < pieces ? [...coefficients.subarray(4 * piece + 4, 4 * piece + 7)] : [0, 0];
      next.forEach((value, order) => assert.ok(Math.abs(value - end[order]!) <= 1e-12, `piece ${piece}, order ${order}: ${end[order]} and ${value}`));
      if (piece === 0) assert.ok(Math.abs(a) + Math.abs(b) <= 1e-12);
    }
  }
  // Half of an even quarter turn is an eighth turn, whose half angle has the sine sin(22.5°).
  const middle: number = 0.5 * way[2]! + sumTerms(bows, 4, 1, "right").values[2]!;
  assert.ok(Math.abs(middle - Math.sqrt((1 - half) / 2)) <= tolerance, String(middle));
});

test("the bow piece count scales with the turn angle and tolerance while staying within the tolerance", (): void => {
  const step = prepareUnitStep(0.5);
  const from: Float64Array = Float64Array.of(0, 0, 0, 1);
  const make = (degrees: number, angleToleranceDegrees: number) => {
    const halfAngle: number = AutoMovieGeometryMath.radians(degrees) / 2;
    const to: Float64Array = Float64Array.of(
      0,
      0,
      AutoMovieGeometryMath.sin(halfAngle),
      AutoMovieGeometryMath.cos(halfAngle),
    );
    const way: Float64Array = to.map((value, c) => value - from[c]!);
    const placed = placeStep(step, 0, 2, 1, way);
    let reads: number = 0;
    const counted = { ...placed, get coefficients(): Float64Array { ++reads; return placed.coefficients; } };
    const tolerance: number = AutoMovieGeometryMath.radians(angleToleranceDegrees) / 2;
    const bows = bowTurn([counted], 0, 2, from, to, tolerance);
    const pieces: number = bows[0]!.times.length - 1;
    // Check S^3 deviation against exact SLERP across 41 samples.
    const sinA: number = AutoMovieGeometryMath.sin(halfAngle);
    for (let i: number = 0; i <= 40; ++i) {
      const t: number = (2 * i) / 40;
      const chord = sumTerms([placed], 4, t, "right").values;
      const bow = sumTerms(bows, 4, t, "right").values;
      const x: number = chord.reduce((sum, v, c) => sum + v * way[c]!, 0) / way.reduce((sum, v) => sum + v * v, 0);
      const w0: number = AutoMovieGeometryMath.sin((1 - x) * halfAngle) / sinA;
      const w1: number = AutoMovieGeometryMath.sin(x * halfAngle) / sinA;
      let err2: number = 0;
      for (let c: number = 0; c < 4; ++c) {
        const diff: number = from[c]! + chord[c]! + bow[c]! - (w0 * from[c]! + w1 * to[c]!);
        err2 += diff * diff;
      }
      assert.ok(Math.sqrt(err2) <= tolerance, `angle ${degrees}, tol ${angleToleranceDegrees} at ${t}: ${Math.sqrt(err2)} > ${tolerance}`);
    }
    return { pieces, reads };
  };
  const gentle = make(60, 1);
  const tight = make(60, 0.05);
  const wide = make(180, 1);
  assert.ok(gentle.pieces < 12, `expected fewer than 12 pieces for 60° at 1°, got ${gentle.pieces}`);
  assert.ok(tight.pieces > gentle.pieces, `tighter tolerance must raise piece count: ${tight.pieces} vs ${gentle.pieces}`);
  assert.ok(wide.pieces > gentle.pieces, `larger angle must raise piece count: ${wide.pieces} vs ${gentle.pieces}`);
  assert.ok(gentle.reads < tight.reads);
});
