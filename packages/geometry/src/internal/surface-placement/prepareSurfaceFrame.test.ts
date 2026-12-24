import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePreparedSurfaceFrame, IAutoMovieVector3 } from "@automovie/interface";

import { prepareSurfaceFrame } from "./prepareSurfaceFrame";

const v = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });
const TRIANGLE: IAutoMovieVector3[] = [v(0, 0, 0), v(3, 0, 0), v(0, 3, 0)];
const plain = (point: Readonly<IAutoMovieVector3>): number[] => [point.x + 0, point.y + 0, point.z + 0];

describe("prepareSurfaceFrame", (): void => {
  test("frames three points at their centroid along the first edge and the right-hand normal", (): void => {
    const prepared: IAutoMoviePreparedSurfaceFrame = prepareSurfaceFrame(TRIANGLE);
    assert.deepEqual(plain(prepared.frame.origin), [1, 1, 0]);
    assert.deepEqual(plain(prepared.frame.forward), [1, 0, 0]);
    assert.deepEqual(plain(prepared.frame.normal), [0, 0, 1]);
    assert.deepEqual(prepared.offsets.map(plain), [[-1, -1, 0], [2, -1, 0], [-1, 2, 0]]);
  });

  test("flips the normal, and with it the side axis, to agree with a reference normal", (): void => {
    const prepared: IAutoMoviePreparedSurfaceFrame = prepareSurfaceFrame(TRIANGLE, v(0, 0, -5));
    assert.deepEqual(plain(prepared.frame.normal), [0, 0, -1]);
    assert.deepEqual(plain(prepared.frame.forward), [1, 0, 0]);
    assert.deepEqual(prepared.offsets.map(plain), [[-1, 1, 0], [2, 1, 0], [-1, -2, 0]]);
  });

  test("frames four and more points on the plane that fits them best", (): void => {
    const square: IAutoMovieVector3[] = [v(0, 0, 0), v(2, 0, 0), v(2, 2, 0), v(0, 2, 0)];
    const near = (actual: number[], expected: number[]): void =>
      assert.ok(actual.every((value: number, i: number): boolean => Math.abs(value - expected[i]!) <= 1e-12), `${actual} vs ${expected}`);
    const prepared: IAutoMoviePreparedSurfaceFrame = prepareSurfaceFrame(square);
    near(plain(prepared.frame.origin), [1, 1, 0]);
    near(plain(prepared.frame.normal), [0, 0, 1]);
    near(prepared.offsets.flatMap(plain), [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]);
    // The reversed order is seen from below, and a reference overrules it.
    near(plain(prepareSurfaceFrame([...square].reverse()).frame.normal), [0, 0, -1]);
    near(plain(prepareSurfaceFrame([...square].reverse(), v(0, 0, 1)).frame.normal), [0, 0, 1]);
    // Corners lifted in turn leave the middle plane, a tenth above the ground.
    const warped: IAutoMoviePreparedSurfaceFrame = prepareSurfaceFrame(square.map((point: IAutoMovieVector3, i: number): IAutoMovieVector3 => ({ ...point, z: i % 2 === 0 ? 0 : 0.2 })));
    near(plain(warped.frame.origin), [1, 1, 0.1]);
    near(plain(warped.frame.normal), [0, 0, 1]);
  });
  test("asks for a reference when the order of many points has no winding, and refuses a line or a ball", (): void => {
    // The crossed square encloses as much area one way as the other.
    const crossed: IAutoMovieVector3[] = [v(0, 0, 0), v(2, 0, 0), v(0, 2, 0), v(2, 2, 0)];
    assert.throws(() => prepareSurfaceFrame(crossed), /need a reference normal/);
    assert.ok(Math.abs(prepareSurfaceFrame(crossed, v(0, 0, 1)).frame.normal.z - 1) <= 1e-12);
    for (const points of [
      [v(0, 0, 0), v(1, 1, 1), v(2, 2, 2), v(3, 3, 3)],
      [v(1, 0, 0), v(-1, 0, 0), v(0, 1, 0), v(0, -1, 0), v(0, 0, 1), v(0, 0, -1)],
    ])
      assert.throws(() => prepareSurfaceFrame(points), /no single plane/);
  });
  test("refuses fewer than three points, a zero or perpendicular reference and overflowing differences", (): void => {
    assert.throws(() => prepareSurfaceFrame(TRIANGLE.slice(0, 2)), /^Error: Surface preparation requires at least three points\.$/);
    assert.throws(() => prepareSurfaceFrame(TRIANGLE, v(0, 0, 0)), /^Error: Surface reference normal must be nonzero\.$/);
    assert.throws(() => prepareSurfaceFrame(TRIANGLE, v(1, 0, 0)), /^Error: Surface reference normal cannot select a normal sign\.$/);
    assert.throws(() => prepareSurfaceFrame([v(-1e308, 0, 0), v(1e308, 0, 0), v(0, 1, 0)]), /^Error: Surface point differences overflow\.$/);
  });

  test("refuses every count below three, a repeated point, collinear points and a span past binary64", (): void => {
    const M: number = Number.MAX_VALUE;
    for (const points of [
      ...[0, 1, 2].map((n: number): IAutoMovieVector3[] => Array.from({ length: n }, (_: unknown, i: number): IAutoMovieVector3 => TRIANGLE[i % 3]!)),
      [TRIANGLE[0]!, TRIANGLE[0]!, TRIANGLE[2]!],
      [v(0, 0, 0), v(1, 1, 1), v(2, 2, 2)],
      [v(-M, 0, 0), v(M, 0, 0), v(0, 1, 0)],
    ])
      assert.throws(() => prepareSurfaceFrame(points), `${points.length} points`);
  });

  test("keeps a triangle of side 1e-180 at its own scale", (): void => {
    const s: number = 1e-180;
    const prepared: IAutoMoviePreparedSurfaceFrame = prepareSurfaceFrame([v(0, 0, 0), v(s, 0, 0), v(0, s, 0)]);
    const offsets: number[][] = prepared.offsets.map((point: IAutoMovieVector3): number[] => plain(point).map((value: number): number => value / s));
    for (const [actual, expected] of [[offsets[0]!, [-1 / 3, -1 / 3, 0]], [offsets[1]!, [2 / 3, -1 / 3, 0]], [offsets[2]!, [-1 / 3, 2 / 3, 0]]])
      assert.ok(actual!.every((value: number, i: number): boolean => Math.abs(value - expected![i]!) <= 1e-6), `${actual}`);
  });

  test("keeps its offsets after the source points change", (): void => {
    const source: IAutoMovieVector3[] = TRIANGLE.map((point: IAutoMovieVector3): IAutoMovieVector3 => ({ ...point }));
    const prepared: IAutoMoviePreparedSurfaceFrame = prepareSurfaceFrame(source);
    source[0]!.x = 999;
    assert.deepEqual(prepared.offsets.map(plain), [[-1, -1, 0], [2, -1, 0], [-1, 2, 0]]);
  });
});
