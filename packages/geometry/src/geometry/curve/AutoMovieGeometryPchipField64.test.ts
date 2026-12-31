import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryPchipField64 } from "./AutoMovieGeometryPchipField64";

describe("AutoMovieGeometryPchipField64", (): void => {
  test("owns one support snapshot and selects only one coefficient row per query", () => {
    for (const n of [16, 32]) {
      let reads = 0, probes = 0;
      const xs = Array.from({ length: n }, (_, i) => i);
      const ys = xs.map(i => [i, -i, i * 2]);
      const samples = ys.map(row => new Proxy(row, {
        get(values, key, receiver) {
          if (key === "0" || key === "1" || key === "2") ++reads;
          return Reflect.get(values, key, receiver);
        },
      }));
      const field = new AutoMovieGeometryPchipField64(xs, samples);
      assert.equal(reads, 3 * n);
      for (const [i, row] of field.coefficients.entries())
        Object.defineProperty(field.coefficients, i, {
          get() { ++probes; return row; },
        });
      const x = n / 2;
      for (const edit of [0, 3, 0]) {
        ys[x]![0] = x + edit;
        const other = new AutoMovieGeometryPchipField64(xs, ys);
        assert.equal(other.at(x)[0], x + edit);
        for (const order of [0, 1, 2] as const) {
          probes = 0;
          const value = field.at(x, order);
          assert.equal(probes, 1);
          assert.equal(value[0], [x, 1, 0][order]);
          if (edit === 0) assert.deepEqual(value, other.at(x, order));
        }
      }
      assert.equal(reads, 3 * n);
    }
  });

  test("derivatives avoid overflowing terms when the cubic result is representable", () => {
    // The Hermite data define a * (t^3 - t^2), including zero initial slope.
    const a = 1e308;
    const field = new AutoMovieGeometryPchipField64([0, 1], [[0], [0]], {
      type: "stations", rows: [[0], [a]],
    });
    assert.deepEqual(field.at(0, 1), [0]);
    assert.deepEqual(field.at(1, 1), [a]);
    assert.deepEqual(field.at(0.5, 2), [a]);
    assert.throws(() => field.at(1, 2), /evaluation must be finite/);
  });

  test("at interpolates values and first/second derivatives across scales, axes, and extrapolation without caller mutation", (): void => {
    const xs: number[] = [0, 2, 5, 10];
    const ys: number[][] = [
      [0, 10, -4],
      [4, 6, -2],
      [25, 0, 4],
      [100, -10, 14],
    ];
    const field: AutoMovieGeometryPchipField64 = new AutoMovieGeometryPchipField64(xs, ys);
    // Mutating caller arrays after construction must not affect the field.
    xs[0] = 999;
    ys[0]![0] = 999;

    // Exact knot reproduction.
    assert.deepEqual(field.at(0), [0, 10, -4]);
    assert.deepEqual(field.at(5, 0), [25, 0, 4]);
    assert.deepEqual(field.at(10, false), [100, -10, 14]);

    // Affine component y[1](x) = 10 - 2x has exact slope -2 and zero second derivative everywhere.
    const midVal: number[] = field.at(7.5);
    const midD1: number[] = field.at(7.5, 1);
    const midD2: number[] = field.at(7.5, 2);
    assert.ok(Math.abs(midVal[1]! - -5) < 1e-12);
    assert.ok(Math.abs(midD1[1]! - -2) < 1e-12);
    assert.ok(Math.abs(midD2[1]!) < 1e-12);
    assert.deepEqual(field.at(7.5, true), midD1);

    // Monotonicity on monotone increasing component 0 in [0, 10].
    let prev: number = field.at(0)[0]!;
    for (let x: number = 0.5; x <= 10; x += 0.5) {
      const curr: number = field.at(x)[0]!;
      assert.ok(curr >= prev - 1e-12);
      prev = curr;
    }

    // Extrapolation outside [0, 10] follows end cubics cleanly (exact affine component).
    assert.ok(Math.abs(field.at(-2)[1]! - 14) < 1e-12);
    assert.ok(Math.abs(field.at(12)[1]! - -14) < 1e-12);
  });

  test("rejects degenerate supports and mismatched rows/derivatives", (): void => {
    assert.throws(() => new AutoMovieGeometryPchipField64([1], [[0]]));
    assert.throws(() => new AutoMovieGeometryPchipField64([0, 0], [[0], [1]]));
    assert.throws(() => new AutoMovieGeometryPchipField64([0, 1], [[0]]));
    assert.throws(
      () => new AutoMovieGeometryPchipField64([0, 1], [[0], [1]], { type: "endpoints", start: [1, 2] }),
    );
  });
});
