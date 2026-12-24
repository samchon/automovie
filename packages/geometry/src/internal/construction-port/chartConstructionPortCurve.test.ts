import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieConstructionPortLoop } from "@automovie/interface";

import { chartConstructionPortCurve } from "./chartConstructionPortCurve";
import { constructionPortAddress } from "./constructionPortAddress";
import { curveConstructionPortCurve } from "./curveConstructionPortCurve";
import type {
  IAutoMovieConstructionPortCurve,
} from "../../geometry/construction/IAutoMovieConstructionPortCurve";

describe("chartConstructionPortCurve", () => {
  // Centre 250 mm at phase 1, semi-axes 125 mm and 0.5 rad.
  const loop = (
    sense: 1 | -1,
    shape?: number[],
    shapeSampling?: IAutoMovieConstructionPortLoop["shapeSampling"],
  ): IAutoMovieConstructionPortLoop => ({
    centre: { station: 0.25, phase: 1 },
    semi: { stationMetres: 0.125, phaseRadians: 0.5 },
    sense,
    ...(shape === undefined ? {} : { shape }),
    ...(shapeSampling === undefined ? {} : { shapeSampling }),
  });
  const close = (actual: [number, number][], expected: [number, number][]): void => {
    assert.equal(actual.length, expected.length);
    actual.forEach((point, k) => point.forEach((value, i) => assert.ok(Math.abs(value - expected[k]![i]!) < 1e-12, `${k}:${i} ${value}`)));
  };

  test("places one address per uniform clock on the full ellipse", () => {
    close(chartConstructionPortCurve(loop(1), 4).addresses, [
      [375, 1],
      [250, 1.5],
      [125, 1],
      [250, 0.5],
    ]);
  });

  test("scales each address by its shape share", () => {
    close(chartConstructionPortCurve(loop(1, [1, 0.5, 0, 1]), 4).addresses, [
      [375, 1],
      [250, 1.25],
      [250, 1],
      [250, 0.5],
    ]);
  });

  test("points every inward direction back toward the centre against the sense", () => {
    close(chartConstructionPortCurve(loop(1), 4).inward, [
      [-125, 0],
      [0, -0.5],
      [125, 0],
      [0, 0.5],
    ]);
    close(chartConstructionPortCurve(loop(-1), 4).inward, [
      [-125, 0],
      [0, 0.5],
      [125, 0],
      [0, -0.5],
    ]);
  });

  test("rejects mismatched shape length by default and under explicit columns mode", () => {
    const shares: number[] = Array.from(
      { length: 24 },
      (_: unknown, j: number): number => 1 + 0.15 * Math.cos((4 * Math.PI * j) / 24),
    );
    for (const sampling of [undefined, "columns"] as const) {
      assert.throws(
        () => chartConstructionPortCurve(loop(1, shares, sampling), 12),
        /requires 12 shares, received 24/,
      );
      const curve = curveConstructionPortCurve(loop(1, shares, sampling), 12, undefined);
      assert.equal(curve.success, false);
    }
  });

  test("preserves exact source knots and original periodic derivatives across divisor and non-divisor counts", () => {
    const m: number = 24;
    const shares: number[] = Array.from(
      { length: m },
      (_: unknown, j: number): number => {
        const psi: number = (2 * Math.PI * j) / m;
        return 1 + 0.18 * Math.cos(2 * psi) + 0.07 * Math.sin(3 * psi);
      },
    );
    const fullDefault = curveConstructionPortCurve(loop(1, shares), m, undefined);
    const fullSource = curveConstructionPortCurve(loop(1, shares, "source"), m, undefined);
    assert.ok(fullDefault.success && fullSource.success);
    // Equal count under source mode reproduces column mode bit-for-bit.
    assert.deepEqual(fullSource.value.addresses, fullDefault.value.addresses);
    assert.deepEqual(fullSource.value.inward, fullDefault.value.inward);

    // Exact divisor counts (12, 8) and non-divisor count (16) keep exact knots
    // at aligned clocks and evaluate the unchanged original 24-knot curve and
    // its first and second derivatives at non-divisor clocks.
    for (const count of [12, 8, 16] as const) {
      const sourceLoop: IAutoMovieConstructionPortLoop = loop(1, shares, "source");
      const charted = chartConstructionPortCurve(sourceLoop, count);
      const curved = curveConstructionPortCurve(sourceLoop, count, undefined);
      assert.ok(curved.success);
      assert.deepEqual(charted.addresses, curved.value.addresses);
      const h: number = 1e-5;
      for (let k: number = 0; k < count; ++k) {
        const psi: number = (2 * Math.PI * k) / count;
        if ((k * m) % count === 0) {
          const knotIndex: number = (k * m) / count;
          const expected: [number, number] = constructionPortAddress(
            sourceLoop,
            psi,
            shares[knotIndex]!,
          );
          assert.ok(Object.is(charted.addresses[k]![0], expected[0]), `count ${count} knot ${k} u`);
          assert.ok(Object.is(charted.addresses[k]![1], expected[1]), `count ${count} knot ${k} v`);
        } else {
          const onOriginal: ReturnType<
            IAutoMovieConstructionPortCurve.ICurve["at"]
          > = fullDefault.value.at(psi);
          const onSampled: ReturnType<
            IAutoMovieConstructionPortCurve.ICurve["at"]
          > = curved.value.at(psi);
          assert.deepEqual(charted.addresses[k], onOriginal.point);
          assert.deepEqual(onSampled.point, onOriginal.point);
          assert.deepEqual(onSampled.first, onOriginal.first);
          assert.deepEqual(onSampled.second, onOriginal.second);
          // Independent finite-difference check of first and second derivatives at non-divisor clocks.
          const plus: [number, number] = curved.value.at(psi + h).point;
          const minus: [number, number] = curved.value.at(psi - h).point;
          for (const axis of [0, 1] as const) {
            const d1: number = (plus[axis] - minus[axis]) / (2 * h);
            const d2: number =
              (plus[axis] - 2 * onSampled.point[axis] + minus[axis]) / (h * h);
            assert.ok(Math.abs(onSampled.first[axis] - d1) < 1e-6, `count ${count} k=${k} d1:${axis}`);
            assert.ok(Math.abs(onSampled.second[axis] - d2) < 1e-3, `count ${count} k=${k} d2:${axis}`);
          }
        }
      }
    }
  });

  test("rejects short, non-positive, and spline-undershooting source shapes", () => {
    for (const bad of [[1, 1], [1, 0, 1, 1], [1, -0.2, 1, 1]]) {
      assert.throws(() => chartConstructionPortCurve(loop(1, bad, "source"), 8));
      const res = curveConstructionPortCurve(loop(1, bad, "source"), 8, undefined);
      assert.equal(res.success, false);
    }
    // Positive knots whose interpolating periodic cubic dips below zero between knots.
    const undershoot: number[] = [0.05, 0.05, 4, 0.05, 0.05, 0.05];
    assert.throws(
      () => chartConstructionPortCurve(loop(1, undershoot, "source"), 12),
      /not positive everywhere/,
    );
    const res = curveConstructionPortCurve(loop(1, undershoot, "source"), 12, undefined);
    assert.equal(res.success, false);
  });
});
