import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import { bracketedMinimum } from "./bracketedMinimum";

describe("bracketedMinimum", () => {
  test("finds a smooth minimum in either input order and the kink of a nonsmooth one", () => {
    for (const [low, high] of [[0, 1], [1, 0]] as const) {
      const found = bracketedMinimum((x: number): number => (x - 0.3) ** 2, low, high, 1e-9);
      assert.ok(Math.abs(found.at - 0.3) <= 1e-4 && Math.abs(found.value) <= 1e-8, `${low}..${high}`);
    }
    assert.ok(Math.abs(bracketedMinimum((x: number): number => Math.abs(x - 0.7), 0, 1, 1e-9).at - 0.7) <= 1e-4);
  });

  test("locates the minimum of x³ - 2x - 5 on [0, 1] at √(2/3)", () => {
    // Brent 1973, chapter 5's test function; f'(x) = 3x² - 2 vanishes at √(2/3).
    const found: AutoMovieGeometryMath.IBracketedMinimumResult = bracketedMinimum(
      (x: number): number => x * x * x - 2 * x - 5,
      0,
      1,
      1e-10,
    );
    const at: number = Math.sqrt(2 / 3);
    assert.ok(Math.abs(found.at - at) <= 1e-7, `${found.at}`);
    assert.ok(Math.abs(found.value - (at * at * at - 2 * at - 5)) <= 1e-14);
  });

  test("converges on a parabola in a few parabolic steps", () => {
    let reads: number = 0;
    const found: AutoMovieGeometryMath.IBracketedMinimumResult = bracketedMinimum(
      (x: number): number => (++reads, (x - 1.25) ** 2 + 3),
      4,
      -2,
      1e-8,
    );
    assert.ok(Math.abs(found.at - 1.25) <= 1e-7 && found.value - 3 <= 1e-14);
    // Golden section alone needs log(6/1e-8)/log(1.618) ≈ 42 reads.
    assert.ok(reads < 20, `${reads}`);
  });

  test("reads only inside the interval and at most limit times", () => {
    const read: number[] = [];
    bracketedMinimum((x: number): number => (read.push(x), Math.abs(x - 0.9)), 0, 1, 1e-12, 5);
    assert.ok(read.length <= 5 && read.every((x: number): boolean => x > 0 && x < 1));
    assert.throws(() => bracketedMinimum((x: number): number => x, 0, 1, 0));
  });

  test("goes on to its tolerance when no limit is stated", () => {
    // Toward an end, one read takes the place to 0.618 of the one before it at
    // most. From 0.382 to a width of 1e-20 needs about 90 of them.
    let reads: number = 0;
    const found: AutoMovieGeometryMath.IBracketedMinimumResult = bracketedMinimum(
      (x: number): number => (++reads, Math.log(x)),
      0,
      1,
      1e-20,
    );
    assert.ok(found.at < 1e-19 && reads > 64, `${found.at} after ${reads}`);
  });

  test("ends on a bracket without a number", () => {
    assert.ok(Number.isNaN(bracketedMinimum((x: number): number => x, 0, NaN, 1e-9).at));
  });
});
