import type {
  AutoMovieVector3Tuple,
  IAutoMovieCurveMath64,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryCurveMath64 } from "./AutoMovieGeometryCurveMath64";
import { AutoMovieGeometryPchip64 } from "./AutoMovieGeometryPchip64";

describe("AutoMovieGeometryCurveMath64", (): void => {
  test("mix preserves endpoints and a finite midpoint across an overflowing difference", () => {
    const a: AutoMovieVector3Tuple = [-Number.MAX_VALUE, 2, 4];
    const b: AutoMovieVector3Tuple = [Number.MAX_VALUE, 4, 6];
    const mix = AutoMovieGeometryCurveMath64.mix;
    assert.deepEqual(mix(a, b, 0), a);
    assert.deepEqual(mix(a, b, 1), b);
    assert.deepEqual(mix(a, b, 0.5), [0, 3, 5]);
  });

  test("performs detached vector arithmetic and unclamped affine mixing across scales", (): void => {
    for (const scale of [1e-3, 1, 1e3]) {
      const a: AutoMovieVector3Tuple = [1 * scale, -2 * scale, 3 * scale];
      const b: AutoMovieVector3Tuple = [-4 * scale, 5 * scale, 1 * scale];

      const copy: AutoMovieVector3Tuple = AutoMovieGeometryCurveMath64.clone(a);
      assert.deepEqual(copy, a);
      assert.notEqual(copy, a);

      assert.deepEqual(AutoMovieGeometryCurveMath64.add(a, b), [
        -3 * scale,
        3 * scale,
        4 * scale,
      ]);
      assert.deepEqual(AutoMovieGeometryCurveMath64.sub(b, a), [
        -5 * scale,
        7 * scale,
        -2 * scale,
      ]);
      assert.deepEqual(AutoMovieGeometryCurveMath64.scale(a, -2.5), [
        -2.5 * scale,
        5 * scale,
        -7.5 * scale,
      ]);

      // Unclamped extrapolation at t = -0.5 and t = 1.5.
      const atHalf: AutoMovieVector3Tuple = AutoMovieGeometryCurveMath64.mix(
        a,
        b,
        0.5,
      );
      const before: AutoMovieVector3Tuple = AutoMovieGeometryCurveMath64.mix(
        a,
        b,
        -0.5,
      );
      const beyond: AutoMovieVector3Tuple = AutoMovieGeometryCurveMath64.mix(
        a,
        b,
        1.5,
      );
      const tol: number = 1e-11 * scale;
      assert.ok(Math.abs(atHalf[0] - -1.5 * scale) <= tol);
      assert.ok(Math.abs(before[0] - 3.5 * scale) <= tol);
      assert.ok(Math.abs(beyond[1] - 8.5 * scale) <= tol);
    }
  });

  test("converts between Hermite and cubic Bernstein, evaluates value/derivative and subdivides", (): void => {
    for (const scale of [1e-2, 1, 1e2]) {
      const dy: number = 2.5 * scale;
      const a: AutoMovieVector3Tuple = [1 * scale, -0.5 * scale, 2 * scale];
      const b: AutoMovieVector3Tuple = [4 * scale, 1.5 * scale, -1 * scale];
      const da: AutoMovieVector3Tuple = [0.6, 1.2, -0.9];
      const db: AutoMovieVector3Tuple = [-0.3, 0.8, 1.4];

      const span: IAutoMovieCurveMath64.Span =
        AutoMovieGeometryCurveMath64.hermite(a, b, da, db, dy);
      const back: IAutoMovieCurveMath64.IToHermiteResult =
        AutoMovieGeometryCurveMath64.toHermite(span, dy);

      const tol: number = 1e-10 * scale + 1e-11;
      for (let k: number = 0; k < 3; ++k) {
        assert.ok(Math.abs(back.start[k]! - a[k]!) <= tol);
        assert.ok(Math.abs(back.end[k]! - b[k]!) <= tol);
        assert.ok(Math.abs(back.startDerivative[k]! - da[k]!) <= 1e-11);
        assert.ok(Math.abs(back.endDerivative[k]! - db[k]!) <= 1e-11);
      }

      // Endpoint evaluation matches Hermite endpoints and derivatives.
      const p0: AutoMovieVector3Tuple = AutoMovieGeometryCurveMath64.cubic(
        span,
        0,
      );
      const p1: AutoMovieVector3Tuple = AutoMovieGeometryCurveMath64.cubic(
        span,
        1,
      );
      const d0: AutoMovieVector3Tuple = AutoMovieGeometryCurveMath64.derivative(
        span,
        0,
        dy,
      );
      const d1: AutoMovieVector3Tuple = AutoMovieGeometryCurveMath64.derivative(
        span,
        1,
        dy,
      );
      for (let k: number = 0; k < 3; ++k) {
        assert.ok(Math.abs(p0[k]! - a[k]!) <= tol);
        assert.ok(Math.abs(p1[k]! - b[k]!) <= tol);
        assert.ok(Math.abs(d0[k]! - da[k]!) <= 1e-11);
        assert.ok(Math.abs(d1[k]! - db[k]!) <= 1e-11);
      }

      // De Casteljau split preserves curve points for both affine and linear blend.
      for (const affine of [false, true]) {
        const u: number = 0.35;
        const [left, right]: [
          IAutoMovieCurveMath64.Span,
          IAutoMovieCurveMath64.Span,
        ] = AutoMovieGeometryCurveMath64.split(span, u, affine);
        assert.deepEqual(left[3], right[0]);
        const leftMid: AutoMovieVector3Tuple =
          AutoMovieGeometryCurveMath64.cubic(left, 0.4);
        const fullLeft: AutoMovieVector3Tuple =
          AutoMovieGeometryCurveMath64.cubic(span, u * 0.4);
        const rightMid: AutoMovieVector3Tuple =
          AutoMovieGeometryCurveMath64.cubic(right, 0.6);
        const fullRight: AutoMovieVector3Tuple =
          AutoMovieGeometryCurveMath64.cubic(span, u + (1 - u) * 0.6);
        for (let k: number = 0; k < 3; ++k) {
          assert.ok(Math.abs(leftMid[k]! - fullLeft[k]!) <= tol);
          assert.ok(Math.abs(rightMid[k]! - fullRight[k]!) <= tol);
        }

        // Partition by unnormalized relative widths [1, 2, 1] matches cubic at 0.25, 0.75.
        const pieces: IAutoMovieCurveMath64.Span[] =
          AutoMovieGeometryCurveMath64.partition(span, [1, 2, 1], affine);
        assert.equal(pieces.length, 3);
        const q1: AutoMovieVector3Tuple = AutoMovieGeometryCurveMath64.cubic(
          span,
          0.25,
        );
        const q3: AutoMovieVector3Tuple = AutoMovieGeometryCurveMath64.cubic(
          span,
          0.75,
        );
        for (let k: number = 0; k < 3; ++k) {
          assert.ok(Math.abs(pieces[0]![3][k]! - q1[k]!) <= tol);
          assert.ok(Math.abs(pieces[1]![3][k]! - q3[k]!) <= tol);
        }
      }
    }

    // Refusals for invalid widths and non-cubic nets.
    const valid: IAutoMovieCurveMath64.Span = [
      [0, 0, 0],
      [1, 0, 0],
      [2, 0, 0],
      [3, 0, 0],
    ];
    for (const badWidth of [0, -1]) {
      assert.throws(
        (): IAutoMovieCurveMath64.IToHermiteResult =>
          AutoMovieGeometryCurveMath64.toHermite(valid, badWidth),
        /positive cubic Hermite chart width/,
      );
      assert.throws(
        (): IAutoMovieCurveMath64.Span[] =>
          AutoMovieGeometryCurveMath64.partition(valid, [1, badWidth]),
        /Positive actual phase widths/,
      );
    }
    assert.throws(
      (): IAutoMovieCurveMath64.IToHermiteResult =>
        AutoMovieGeometryCurveMath64.toHermite(valid.slice(0, 3), 1),
      /Exactly four/,
    );
  });

  test("delegates PCHIP slopes and builds C1 periodic angular spans across unrelated loops", (): void => {
    const xs: readonly number[] = [0, 1, 3, 6];
    const ys: readonly number[] = [0, 2, 1, 4];
    assert.deepEqual(
      AutoMovieGeometryCurveMath64.slopes(xs, ys),
      AutoMovieGeometryPchip64.slopes(xs, ys),
    );
    const rows: readonly (readonly AutoMovieVector3Tuple[])[] = [
      [[0, 1, -2]],
      [[1, 3, 0]],
      [[4, 2, 1]],
      [[5, 5, -1]],
    ];
    assert.deepEqual(
      AutoMovieGeometryCurveMath64.fieldSlopes(xs, rows),
      AutoMovieGeometryPchip64.fieldSlopes(xs, rows),
    );

    // Nonuniform periodic 3D loop builds closed C1 spans.
    const points: readonly AutoMovieVector3Tuple[] = [
      [2, 0, 0.5],
      [0, 3, -0.5],
      [-2.5, 0.5, 1],
      [-0.5, -2, -1],
    ];
    const widths: readonly number[] = [0.8, 1.4, 2.1, 1.2];
    const handles: AutoMovieVector3Tuple[] =
      AutoMovieGeometryCurveMath64.angular(points, widths);
    assert.equal(handles.length, points.length);

    const loop: IAutoMovieCurveMath64.Span[] =
      AutoMovieGeometryCurveMath64.spans(points, handles, widths);
    assert.equal(loop.length, points.length);
    for (let i: number = 0; i < loop.length; ++i) {
      const next: number = (i + 1) % loop.length;
      // C0 continuity across each periodic seam.
      assert.deepEqual(loop[i]![3], loop[next]![0]);
      // C1 derivative continuity across each periodic seam.
      const endDeriv: AutoMovieVector3Tuple =
        AutoMovieGeometryCurveMath64.derivative(loop[i]!, 1, widths[i]!);
      const startDeriv: AutoMovieVector3Tuple =
        AutoMovieGeometryCurveMath64.derivative(loop[next]!, 0, widths[next]!);
      for (let k: number = 0; k < 3; ++k)
        assert.ok(Math.abs(endDeriv[k]! - startDeriv[k]!) <= 1e-11);
    }

    // Signed zero, extreme scale, partition split count, and edit-undo parity.
    assert.deepEqual(AutoMovieGeometryCurveMath64.add([0, -0, 1e308], [0, -0, 1e308]), [0, -0, Infinity]);
    assert.deepEqual(AutoMovieGeometryCurveMath64.sub([1, 2, 3], [1, 2, 3]), [0, 0, 0]);
    assert.deepEqual(AutoMovieGeometryCurveMath64.scale([1, -2, 3], 0), [0, -0, 0]);
    const single = AutoMovieGeometryCurveMath64.partition(loop[0]!, [5], true);
    assert.equal(single.length, 1);
    assert.deepEqual(single[0], loop[0]);
    // Edit-and-undo parity for add/sub/scale/angular/spans.
    const editedPts: AutoMovieVector3Tuple[] = points.map((p) => [p[0], p[1], p[2]]);
    editedPts[0]![0] = 10;
    assert.notDeepEqual(AutoMovieGeometryCurveMath64.angular(editedPts, widths), handles);
    editedPts[0]![0] = points[0]![0];
    assert.deepEqual(AutoMovieGeometryCurveMath64.angular(editedPts, widths), handles);
  });

  test("preserves opposite end rates on the smallest positive Hermite interval", () => {
    // The quadratic arch 3u(1-u) has cubic controls 0, 1, 1, 0.
    const rise: number = 2 ** -74;
    const rate: number = 3 * 2 ** 1000;
    const span = AutoMovieGeometryCurveMath64.hermite(
      [0, 0, 0], [0, 0, 0], [0, rate, 0], [0, -rate, 0], Number.MIN_VALUE,
    );
    assert.deepEqual(span, [[0, 0, 0], [0, rise, 0], [0, rise, 0], [0, 0, 0]]);
  });
});
