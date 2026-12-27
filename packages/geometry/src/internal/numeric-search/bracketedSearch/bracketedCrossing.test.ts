import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import { bracketedCrossing } from "./bracketedCrossing";

describe("bracketedCrossing", () => {
  const past = (value: number): boolean => value > 0;

  test("keeps low not past and high past, no wider than the tolerance", () => {
    const found: AutoMovieGeometryMath.IBracketedCrossingResult = bracketedCrossing({
      f: (x: number): number => x * x - 2,
      past,
      low: 0,
      high: 2,
      tolerance: 1e-12,
    });
    assert.ok(found.low * found.low - 2 <= 0 && found.high * found.high - 2 > 0);
    assert.ok(found.high - found.low <= 1e-12 && found.low <= Math.SQRT2 && Math.SQRT2 <= found.high);
  });

  test("reads neither end when the caller knows both readings", () => {
    const read: number[] = [];
    bracketedCrossing({
      f: (x: number): number => (read.push(x), x - 0.25),
      past,
      low: 0,
      high: 1,
      known: { low: -0.25, high: 0.75 },
      tolerance: 1e-6,
    });
    assert.ok(read.length > 0 && read.every((x: number): boolean => x > 0 && x < 1));
  });

  test("bisects a reading that jumps instead of crossing zero", () => {
    // A step reading has no root to interpolate; bisection alone closes it.
    const found: AutoMovieGeometryMath.IBracketedCrossingResult = bracketedCrossing({
      f: (x: number): number => (x < 0.7 ? 0 : 1),
      past,
      low: 0,
      high: 1,
      tolerance: 1e-9,
    });
    assert.ok(found.low < 0.7 && found.high >= 0.7 && found.high - found.low <= 1e-9);
  });

  test("takes fewer reads than bisection on a smooth reading", () => {
    let reads: number = 0;
    bracketedCrossing({
      f: (x: number): number => (++reads, Math.exp(x) - 3),
      past,
      low: 0,
      high: 2,
      tolerance: 1e-12,
    });
    // Bisection needs ceil(log2(2e12)) = 41 reads plus the two ends.
    assert.ok(reads < 43, `${reads}`);
  });

  test("closes both sides of a located root down to neighbouring numbers without bisecting the whole bracket", () => {
    // The chord meets the first root exactly and the others but for rounding, and the far end has not moved then.
    for (const root of [3, 1 / 3, Math.PI, 7.1])
      for (const sense of [1, -1]) {
        let reads: number = 0;
        const found: AutoMovieGeometryMath.IBracketedCrossingResult = bracketedCrossing({
          f: (x: number): number => (++reads, 0.37 * (x - root)),
          past: (value: number): boolean => (sense > 0 ? value > 0 : value >= 0),
          low: 0,
          high: 8,
          tolerance: Number.MIN_VALUE,
        });
        assert.ok(found.low <= root && found.high >= root && found.high - found.low <= 2 * Number.EPSILON * root, `${found.low}, ${found.high}`);
        assert.ok(reads <= 12, `${reads} readings for ${root}`);
      }
  });
});
