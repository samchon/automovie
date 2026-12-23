import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IPrepareSplitForkSkinFork } from "./IPrepareSplitForkSkinFork";
import { prepareSplitForkSkinPlaneWindow } from "./prepareSplitForkSkinPlaneWindow";
import { prepareSplitForkSkinWindow } from "./prepareSplitForkSkinWindow";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

describe("prepareSplitForkSkinPlaneWindow", () => {
  // A fork chart at the origin whose plane coordinates are world x and y.
  const chart = {
    origin: [0, 0, 0],
    normal: [0, 0, 1],
    plane: (value: readonly number[]): [number, number] => [value[0]!, value[1]!],
  } as unknown as IPrepareSplitForkSkinFork;
  // The paraboloid (u, v, u^2 - v^2) in its own chart.
  const jet = (u: number, v: number): IAutoMovieSolidSurface.IJet => ({
    p: [u, v, u * u - v * v],
    u: [1, 0, 2 * u],
    v: [0, 1, -2 * v],
    uu: [0, 0, 2],
    uv: [0, 0, 0],
    vv: [0, 0, -2],
  });
  const radius: number = 1;
  // The window of the squared plane radius, from 0.3 r to r.
  const scalar = (u: number, v: number): number => prepareSplitForkSkinWindow(u * u + v * v, (0.3 * radius) ** 2, radius * radius)[0];

  test("holds one with no derivative inside the inner radius", () => {
    assert.deepEqual(prepareSplitForkSkinPlaneWindow(chart, jet(0.1, 0.2), radius), [1, 0, 0, 0, 0, 0]);
  });

  test("holds zero outside the radius", () => {
    assert.deepEqual(prepareSplitForkSkinPlaneWindow(chart, jet(1, 0.5), radius), [0, 0, 0, 0, 0, 0]);
  });

  test("returns the window's 2-jet in the surface's own chart", () => {
    const h: number = 1e-4;
    const [u, v] = [0.5, 0.3];
    const [w, wu, wv, wuu, wuv, wvv] = prepareSplitForkSkinPlaneWindow(chart, jet(u, v), radius);
    const near = (actual: number, expected: number, tolerance: number): void =>
      assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} vs ${expected}`);
    near(w, scalar(u, v), 0);
    near(wu, (scalar(u + h, v) - scalar(u - h, v)) / (2 * h), 1e-7);
    near(wv, (scalar(u, v + h) - scalar(u, v - h)) / (2 * h), 1e-7);
    near(wuu, (scalar(u + h, v) - 2 * scalar(u, v) + scalar(u - h, v)) / (h * h), 1e-5);
    near(wvv, (scalar(u, v + h) - 2 * scalar(u, v) + scalar(u, v - h)) / (h * h), 1e-5);
    near(wuv, (scalar(u + h, v + h) - scalar(u + h, v - h) - scalar(u - h, v + h) + scalar(u - h, v - h)) / (4 * h * h), 1e-5);
  });
});
