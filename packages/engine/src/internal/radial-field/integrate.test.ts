import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieIntegrateRadialField } from "@automovie/interface";
import { integrate } from "./integrate";
import type { Point } from "./Point";

const site = (x: number, y: number, z: number) => ({ x, y, z }) as IAutoMovieIntegrateRadialField.ISite;
const SQUARE: Point[] = [[-2, -2], [2, -2], [2, 2], [-2, 2]];
const close = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-14 * Math.max(1, Math.abs(b));

describe("integrate", () => {
  test("integrates (q0 - r^2 / R^2)^p over a cell holding the whole support as pi R^2 q0^(p+1) / (p+1)", () => {
    // The disk integral of (q0 - r^2)^p over r^2 <= q0 is pi q0^(p+1) / (p+1) for R = 1.
    assert.ok(close(integrate(SQUARE, site(0, 0, 0), 1, 2).integral, Math.PI / 3));
    assert.ok(close(integrate(SQUARE, site(0, 0, 0), 1, 3).integral, Math.PI / 4));
    assert.ok(close(integrate(SQUARE, site(0.5, -0.25, 0.6), 1, 2).integral, (Math.PI * 0.64 ** 3) / 3));
    const r: IAutoMovieIntegrateRadialField.IOutput = integrate(SQUARE, site(0, 0, 0), 1, 2) as IAutoMovieIntegrateRadialField.IOutput;
    assert.ok(Math.abs(r.gradient[0]) <= 1e-15 && Math.abs(r.gradient[1]) <= 1e-15);
  });

  test("halves the integral on a half-plane cell and integrates the field along the cutting edge", () => {
    const half: Point[] = [[0, -2], [2, -2], [2, 2], [0, 2]];
    const result = integrate(half, site(0, 0, 0), 1, 2);
    assert.ok(close(result.integral, Math.PI / 6));
    // The edge x = 0 runs downward, length 4: -(integral of (1 - y^2)^2 over [-1, 1]) = -16/15.
    assert.ok(close(result.gradient[0], -16 / 15));
    assert.ok(Math.abs(result.gradient[1]) <= 1e-15);
  });

  test("contributes nothing from a sphere that does not reach the plane or a degenerate cell", () => {
    assert.deepEqual(integrate(SQUARE, site(0, 0, 1), 1, 2), { integral: 0, gradient: [0, 0] });
    assert.deepEqual(integrate([[0, 0], [1, 0]], site(0, 0, 0), 1, 2), { integral: 0, gradient: [0, 0] });
  });
});
