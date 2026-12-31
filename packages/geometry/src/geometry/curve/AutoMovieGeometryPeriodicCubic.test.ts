import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryPeriodicCubic } from "./AutoMovieGeometryPeriodicCubic";

describe("AutoMovieGeometryPeriodicCubic", (): void => {
  test("one cyclic solve serves all phases and one frozen enclosure across edits", () => {
    for (const n of [8, 16]) {
      let reads = 0;
      const values = Array.from({ length: n }, (_, i) => i % 3);
      const samples = new Proxy(values, {
        get(target, key, receiver) {
          if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
          return Reflect.get(target, key, receiver);
        },
      });
      const original = AutoMovieGeometryPeriodicCubic.create(samples);
      assert.equal(reads, n);
      const range = original.range();
      assert.ok(Object.isFrozen(range));
      for (const edit of [0, 4, 0]) {
        values[0] = edit;
        const fresh = AutoMovieGeometryPeriodicCubic.create(values);
        assert.equal(fresh.at(0), edit);
        assert.equal(original.at(0), 0);
        assert.equal(original.range(), range);
        for (const phase of [-0.2, Math.PI / n, 2 * Math.PI]) {
          const value = original.at(phase);
          assert.ok(range[0] <= value && value <= range[1]);
          if (edit === 0) assert.equal(value, fresh.at(phase));
        }
        if (edit === 0) assert.deepEqual(fresh.range(), range);
      }
      assert.equal(reads, n);
    }
  });

  test("interpolates periodic samples across scales, wraps modulo 2pi and encloses its range outward", (): void => {
    for (const scale of [1e-2, 1, 1e2]) {
      const values: readonly number[] = [
        2 * scale,
        5 * scale,
        1 * scale,
        -3 * scale,
        0,
        4 * scale,
      ];
      const prepared = AutoMovieGeometryPeriodicCubic.create(values);
      const tol: number = 1e-11 * scale;
      const step: number = (2 * Math.PI) / values.length;

      for (let i: number = 0; i < values.length; ++i) {
        const psi: number = i * step;
        assert.ok(Math.abs(prepared.at(psi) - values[i]!) <= tol);
        assert.ok(Math.abs(prepared.at(psi + 2 * Math.PI) - values[i]!) <= tol);
        assert.ok(Math.abs(prepared.at(psi - 2 * Math.PI) - values[i]!) <= tol);
      }

      const [lo, hi]: readonly [number, number] = prepared.range();
      assert.ok(lo <= hi);
      for (let k: number = 0; k < 64; ++k) {
        const sample: number = prepared.at((k / 64) * 2 * Math.PI);
        assert.ok(sample >= lo && sample <= hi);
      }
    }

    // Fewer than three controls refuse range().
    assert.throws(
      () => AutoMovieGeometryPeriodicCubic.create([1, 2]).range(),
      /at least three/,
    );
  });

  test("matches an independent cyclic tridiagonal solve, also at extreme phases", (): void => {
    // Independent Gaussian-elimination solve of cyclic 1,4,1 system for m = 16.
    const m = 16;
    const h = (2 * Math.PI) / m;
    const vals = Array.from({ length: m }, (_, j) => Math.sin(2 * j * h) + 0.5 * Math.cos(3 * j * h));
    const aug = Array.from({ length: m }, (_, j) => {
      const row = new Array<number>(m + 1).fill(0);
      row[(j + m - 1) % m] = 1;
      row[j] = 4;
      row[(j + 1) % m] = 1;
      row[m] = (6 * (vals[(j + 1) % m]! - 2 * vals[j]! + vals[(j + m - 1) % m]!)) / (h * h);
      return row;
    });
    for (let col = 0; col < m; ++col) {
      let pivot = col;
      for (let r = col + 1; r < m; ++r)
        if (Math.abs(aug[r]![col]!) > Math.abs(aug[pivot]![col]!)) pivot = r;
      [aug[col], aug[pivot]] = [aug[pivot]!, aug[col]!];
      for (let r = col + 1; r < m; ++r) {
        const factor = aug[r]![col]! / aug[col]![col]!;
        for (let c = col; c <= m; ++c) aug[r]![c] = aug[r]![c]! - factor * aug[col]![c]!;
      }
    }
    const M = new Array<number>(m).fill(0);
    for (let r = m - 1; r >= 0; --r) {
      let sum = aug[r]![m]!;
      for (let c = r + 1; c < m; ++c) sum -= aug[r]![c]! * M[c]!;
      M[r] = sum / aug[r]![r]!;
    }
    const spline = AutoMovieGeometryPeriodicCubic.create(vals);
    for (let j = 0; j < m; ++j) {
      const t = 0.37 * h;
      const a = M[j]!;
      const b = M[(j + 1) % m]!;
      const slope = (vals[(j + 1) % m]! - vals[j]!) / h - (h * (2 * a + b)) / 6;
      const refVal = vals[j]! + t * (slope + t * (a / 2 + (t * (b - a)) / (6 * h)));
      const got = spline.at(j * h + t);
      assert.ok(Math.abs(got - refVal) <= 1e-12, `j=${j}: got=${got} ref=${refVal}`);
      // Large wrapped phase stays inside outward enclosure.
      const wrapped = spline.at(j * h + t + 1000 * 2 * Math.PI);
      assert.ok(Math.abs(wrapped - refVal) <= 1e-9);
    }
    const [lo, hi] = spline.range();
    for (let k = 0; k < 256; ++k) {
      const v = spline.at((k / 256) * 2 * Math.PI);
      assert.ok(lo <= v && v <= hi);
    }
  });

  test("keeps the bits of large samples and refuses those whose solve could overflow", (): void => {
    // A power of two changes no significand, so the large curve is the small one times that power.
    const unit = AutoMovieGeometryPeriodicCubic.create([0, 1, 0, -1]);
    const factor: number = 2 ** 1015;
    const large = AutoMovieGeometryPeriodicCubic.create([0, factor, 0, -factor]);
    for (let k = 0; k < 32; ++k) {
      const phase: number = (2 * Math.PI * k) / 32;
      assert.ok(Object.is(large.at(phase), unit.at(phase) * factor), `${phase}`);
    }
    // The controls of each quarter are 0, 1/2, 1 and 1 up to sign, so their hull ends at the samples.
    const [low, high] = large.range();
    assert.ok(low <= -factor && low >= -factor * (1 + 1e-9), `${low}`);
    assert.ok(high >= factor && high <= factor * (1 + 1e-9), `${high}`);
    assert.throws(
      () => AutoMovieGeometryPeriodicCubic.create([0, 2 ** 1020, 0, -(2 ** 1020)]),
      /^Error: Periodic cubic must stay within binary64$/,
    );
  });
});
