import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryLoftContract } from "./AutoMovieGeometryLoftContract";

describe("AutoMovieGeometryLoftContract", (): void => {
  test("stations and splineGap admit strictly increasing spans across scales and refuse degenerate station lists", (): void => {
    for (const [scale, stations] of [
      [0.001, [0, 0.0005, 0.001]],
      [1, [-2, 0, 3.5, 10]],
      [1000, [100, 600, 1100]],
    ] as const) {
      const gap: number = AutoMovieGeometryLoftContract.splineGap(stations);
      assert.ok(
        Math.abs(
          gap -
            AutoMovieGeometryLoftContract.SPLINE_GAP_SHARE *
              Math.abs(stations[stations.length - 1]! - stations[0]!),
        ) <= 1e-15 * scale,
      );
      assert.deepEqual(AutoMovieGeometryLoftContract.stations("test", stations, gap), stations);
    }
    assert.throws(() => AutoMovieGeometryLoftContract.stations("test", [1], 1e-6), /test/);
    assert.throws(() => AutoMovieGeometryLoftContract.stations("test", [0, 0.0001, 1], 0.01), /test/);
  });

  test("jet admits finite values within bound and refuses out-of-bound or non-finite entries", (): void => {
    const ok: readonly number[] = [-10, 0, 10];
    assert.deepEqual(AutoMovieGeometryLoftContract.jet("chain", ok, 10), ok);
    assert.throws(() => AutoMovieGeometryLoftContract.jet("chain", [0, 10.1], 10), /chain/);
    assert.throws(() => AutoMovieGeometryLoftContract.jet("chain", [Infinity], AutoMovieGeometryLoftContract.FINITE), /chain/);
  });

  test("ring admits closed rings with non-zero horizontal area across scales and refuses collinear or short rings", (): void => {
    for (const r of [0.01, 1, 500]) {
      const square: readonly (readonly [number, number, number])[] = [
        [r, 0, 0],
        [0, 5, r],
        [-r, 0, 0],
        [0, -5, -r],
      ];
      assert.deepEqual(AutoMovieGeometryLoftContract.ring("chain", 0, square), square);
    }
    assert.throws(
      () => AutoMovieGeometryLoftContract.ring("chain", 1, [[0, 0, 0], [1, 0, 0], [2, 0, 0]]),
      /chain/,
    );
    assert.throws(
      () => AutoMovieGeometryLoftContract.ring("chain", 2, [[0, 0, 0], [1, 0, 1]]),
      /chain/,
    );
  });
});

test("retains a translated concave ring in either winding even when rounded area vanishes", () => {
  // Integer XZ offsets give a 5 by 3 rectangle minus a 3 by 2 notch.
  // At 2^40 every product loses its small offset product, but the
  // coordinates themselves still distinguish every vertex.
  for (const base of [0, 1099511627776, -1099511627776]) {
    const corner = (x: number, z: number): [number, number, number] =>
      [base + x, x - z, base + z];
    const ring = [
      corner(0, 0), corner(5, 0), corner(5, 1),
      corner(2, 1), corner(2, 3), corner(0, 3),
    ];
    for (const order of [ring, [...ring].reverse()]) {
      const rounded = order.reduce((area, p, i) => {
        const q = order[(i + 1) % order.length]!;
        return area + (p[0] * q[2] - q[0] * p[2]);
      }, 0);
      assert.equal(Math.abs(rounded), base === 0 ? 18 : 0);
      assert.equal(AutoMovieGeometryLoftContract.ring("notch", 7, order), order);
    }
    assert.throws(
      () => AutoMovieGeometryLoftContract.ring("slope", 11, [
        corner(-2, -4), corner(0, 0), corner(5, 10),
      ]),
      /slope: layer 11.*no area/,
    );
  }
});
