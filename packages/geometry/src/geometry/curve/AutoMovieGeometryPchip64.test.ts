import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryPchip64 } from "./AutoMovieGeometryPchip64";

describe("AutoMovieGeometryPchip64", (): void => {
  test("evaluates monotone and non-monotone splines across scales and chooses the right knot interval", (): void => {
    for (const scale of [1e-3, 1, 1e3]) {
      const xs: readonly number[] = [0, 1 * scale, 3 * scale, 6 * scale];
      const ys: readonly number[] = [
        -2 * scale,
        0,
        4 * scale,
        10 * scale,
      ];
      // Exact linear function y = 2x - 2*scale reproduces everywhere.
      const linear: AutoMovieGeometryPchip64 = new AutoMovieGeometryPchip64(
        xs,
        ys,
      );
      for (const t of [0, 0.5, 1, 2.25, 3, 6]) {
        const x: number = t * scale;
        assert.ok(Math.abs(linear.at(x) - (2 * x - 2 * scale)) <= 1e-11 * scale);
        assert.ok(Math.abs(linear.at(x, true) - 2) <= 1e-11);
      }

      // Monotone bump preserves monotonicity without overshoot.
      const bumpXs: readonly number[] = [0, 1 * scale, 2 * scale, 5 * scale];
      const bumpYs: readonly number[] = [0, 1 * scale, 1 * scale, 4 * scale];
      const bump: AutoMovieGeometryPchip64 = new AutoMovieGeometryPchip64(
        bumpXs,
        bumpYs,
      );
      for (let i: number = 0; i <= 20; ++i) {
        const x: number = (1 + i / 20) * scale;
        assert.ok(Math.abs(bump.at(x) - 1 * scale) <= 1e-12 * scale);
      }
      assert.equal(bump.at(1 * scale, true), 0);
      assert.equal(bump.at(2 * scale, true), 0);
    }

    // Explicit derivatives allow a derivative jump at an interior knot; at() picks right interval.
    const piecewise: AutoMovieGeometryPchip64 = new AutoMovieGeometryPchip64(
      [0, 1, 2],
      [0, 1, 3],
      [1, 2, 2],
    );
    assert.equal(piecewise.at(1, false), 1);
    assert.equal(piecewise.at(1, true), 2);

    // Out-of-range and NaN coordinates throw.
    for (const bad of [-1e-9, 2 + 1e-9, Number.NaN, Number.POSITIVE_INFINITY])
      assert.throws(
        (): number => piecewise.at(bad),
        /Outside scalar spline coordinate range/,
      );
  });

  test("resolves scalar slopes, secant slopes and 3D field slopes and refuses invalid inputs", (): void => {
    // Two stations use their common secant.
    assert.deepEqual(AutoMovieGeometryPchip64.slopes([2, 6], [1, 9]), [2, 2]);
    assert.deepEqual(AutoMovieGeometryPchip64.fromSecants([4], [2]), [2, 2]);

    // Weighted harmonic mean and interior extremum flattening.
    assert.deepEqual(
      AutoMovieGeometryPchip64.fromSecants([1, 2], [1, 4]),
      [0, 1.5, 6],
    );
    assert.deepEqual(
      AutoMovieGeometryPchip64.slopes([0, 1, 2], [0, 3, 0]),
      [6, 0, -6],
    );

    // 3D field slopes agree per component across independent nodes and axes.
    const xs: readonly number[] = [-2, 0, 3, 4];
    const rows: readonly (readonly [number, number, number][])[] = [
      [
        [0, 5, -1],
        [1, 1, 1],
      ],
      [
        [2, 5, 3],
        [1, 3, -1],
      ],
      [
        [8, 2, 0],
        [4, 9, -4],
      ],
      [
        [10, 2, -2],
        [6, 9, -6],
      ],
    ];
    const field: [number, number, number][][] =
      AutoMovieGeometryPchip64.fieldSlopes(xs, rows);
    assert.equal(field.length, xs.length);
    for (let node: number = 0; node < 2; ++node)
      for (let axis: number = 0; axis < 3; ++axis) {
        const expected: number[] = AutoMovieGeometryPchip64.slopes(
          xs,
          rows.map(
            (row: readonly [number, number, number][]): number =>
              row[node]![axis]!,
          ),
        );
        for (let i: number = 0; i < xs.length; ++i)
          assert.equal(field[i]![node]![axis], expected[i]);
      }

    // Refusals for invalid stations, widths, secants and node shapes.
    assert.throws(
      (): number[] => AutoMovieGeometryPchip64.slopes([0], [1]),
      /At least two/,
    );
    assert.throws(
      (): number[] => AutoMovieGeometryPchip64.slopes([0, 1, 1], [0, 1, 2]),
      /Increasing/,
    );
    assert.throws(
      (): number[] =>
        AutoMovieGeometryPchip64.slopes([0, Number.NaN, 2], [0, 1, 2]),
      /Increasing/,
    );
    assert.throws(
      (): number[] => AutoMovieGeometryPchip64.slopes([0, 1], [0]),
      /Matching spline values/,
    );
    assert.throws(
      (): number[] => AutoMovieGeometryPchip64.fromSecants([], []),
      /Positive widths/,
    );
    assert.throws(
      (): number[] =>
        AutoMovieGeometryPchip64.fromSecants([1, Number.NaN], [1, 1]),
      /Positive widths/,
    );
    assert.throws(
      (): number[] =>
        AutoMovieGeometryPchip64.fromSecants([1, 1], [1, Number.POSITIVE_INFINITY]),
      /Positive widths/,
    );
    assert.throws(
      (): [number, number, number][][] =>
        AutoMovieGeometryPchip64.fieldSlopes([0, 1], [[[0, 0]], [[1, 1]]]),
      /Three-component/,
    );
  });
});
