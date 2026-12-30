import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { createPeriodicCubic } from "./createPeriodicCubic";

describe("createPeriodicCubic", () => {
  test("reads each periodic control once for both phase and range queries", () => {
    for (const n of [8, 16]) {
      const values: number[] = new Array<number>(n);
      let reads: number = 0;
      let first: number = 3;
      for (let i: number = 0; i < n; ++i)
        Object.defineProperty(values, i, {
          get(): number { ++reads; return i === 0 ? first : 2; },
        });
      const cubic = createPeriodicCubic(values);
      first = 99;
      assert.equal(cubic.at(0), 3);
      const bounds = cubic.range();
      assert.ok(bounds[0] <= 2 && bounds[1] >= 3 && bounds[1] < 4);
      assert.deepEqual(cubic.range(), bounds);
      assert.equal(cubic.at(2 * Math.PI), 3);
      assert.equal(reads, n);
    }
  });

  test("reads a constant cycle as that constant with an exact range", () => {
    const cubic = createPeriodicCubic([2, 2, 2]);
    assert.equal(cubic.at(1.234), 2);
    assert.deepEqual(cubic.range(), [2, 2]);
  });

  test("interpolates the controls at the knots", () => {
    // Phase zero wraps exactly to t = 0; the other knots pass through
    // (psi + 2 pi) mod 2 pi, which may round their last bits.
    const cubic = createPeriodicCubic([0, 1, 0, -1]);
    assert.equal(cubic.at(0), 0);
    assert.ok(Math.abs(cubic.at(Math.PI / 2) - 1) <= 1e-12);
    assert.ok(Math.abs(cubic.at(Math.PI)) <= 1e-12);
    assert.ok(Math.abs(cubic.at((3 * Math.PI) / 2) + 1) <= 1e-12);
  });

  test("wraps phases periodically", () => {
    const cubic = createPeriodicCubic([0, 1, 0, -1]);
    assert.ok(Math.abs(cubic.at(-Math.PI / 2) + 1) <= 1e-12);
    assert.ok(Math.abs(cubic.at(2 * Math.PI + 1) - cubic.at(1)) <= 1e-12);
  });

  test("encloses every sampled value in its range", () => {
    const cubic = createPeriodicCubic([0, 1, 0, -1]);
    const [low, high] = cubic.range();
    assert.ok(low <= -1 && high >= 1);
    for (let k: number = 0; k < 16; k++) {
      const value: number = cubic.at((2 * Math.PI * k) / 16);
      assert.ok(low <= value && value <= high, `${k}: ${value}`);
    }
  });

  test("keeps eight cosine samples even and within 0.005 of the cosine", () => {
    const samples: number[] = Array.from({ length: 8 }, (_: unknown, j: number): number => AutoMovieGeometryMath.cos((2 * Math.PI * j) / 8));
    const { at } = createPeriodicCubic(samples);
    // Every second phase stands midway between two samples, where the cubic is farthest from the cosine.
    for (let k: number = 0; k < 16; k++) {
      const psi: number = (2 * Math.PI * k) / 16;
      assert.ok(Math.abs(at(psi + 2 * Math.PI) - at(psi)) <= 1e-12, `period ${psi}`);
      assert.ok(Math.abs(at(-psi) - at(psi)) <= 1e-12, `even ${psi}`);
      assert.ok(Math.abs(at(psi) - AutoMovieGeometryMath.cos(psi)) <= 0.005, `close ${psi}`);
    }
    const [low, high] = createPeriodicCubic(samples).range();
    assert.ok(low >= -1.01 && high <= 1.01);
  });

  test("keeps a contained three-span cycle inside its source domain", () => {
    // Controls [2, 3, 2] define the C2 spans 2+u+u^2-u^3, 3-2u^2+u^3 and
    // 2-u+u^2 on local u in [0, 1]. Their stationary values 3 and 7/4 bound
    // the curve, and their Bernstein hull [5/3, 3] lies inside [3/2, 7/2].
    const tolerance: number = 4096 * Number.EPSILON;
    const h: number = (2 * Math.PI) / 3;
    const controls: number[] = [2, 3, 2];
    const cubic = createPeriodicCubic(controls);
    for (const [phase, expected] of [
      [0, 2],
      [h / 2, 21 / 8],
      [h, 3],
      [(3 * h) / 2, 21 / 8],
      [2 * h, 2],
      [(5 * h) / 2, 7 / 4],
      [2 * Math.PI, 2],
      [-h / 2, 7 / 4],
    ] as const)
      assert.ok(Math.abs(cubic.at(phase) - expected) <= tolerance, `${phase}`);
    const [low, high] = cubic.range();
    assert.ok(low <= 7 / 4 && high >= 3, "the range keeps both extrema");
    assert.ok(low >= 3 / 2 && high <= 7 / 2, "the range stays local to the domain");
    assert.deepEqual(controls, [2, 3, 2]);
  });

  test("keeps a genuine overshoot outside the control span", () => {
    // Solving the four cyclic equations for [1, 1, 2, 2] gives midpoint values
    // 13/16 and 35/16, so the range cannot narrow to the controls' [1, 2].
    const tolerance: number = 4096 * Number.EPSILON;
    const controls: number[] = [1, 1, 2, 2];
    const cubic = createPeriodicCubic(controls);
    assert.ok(Math.abs(cubic.at(Math.PI / 4) - 13 / 16) <= tolerance);
    assert.ok(Math.abs(cubic.at((5 * Math.PI) / 4) - 35 / 16) <= tolerance);
    const [low, high] = cubic.range();
    assert.ok(low <= 13 / 16 && high >= 35 / 16);
    assert.deepEqual(controls, [1, 1, 2, 2]);
  });

  test("keeps a constant cycle exact at wrapped phases without changing its controls", () => {
    const controls: number[] = [2, 2, 2];
    const cubic = createPeriodicCubic(controls);
    for (const phase of [-Math.PI, 0, Math.PI, 7 * Math.PI])
      assert.ok(Math.abs(cubic.at(phase) - 2) <= 4096 * Number.EPSILON, `${phase}`);
    assert.deepEqual(controls, [2, 2, 2]);
  });

  test("refuses a range for fewer than three controls", () => {
    assert.throws(
      () => createPeriodicCubic([1, 2]).range(),
      /^Error: periodic cubic range unavailable: needs at least three controls and curvatures$/,
    );
  });
});
