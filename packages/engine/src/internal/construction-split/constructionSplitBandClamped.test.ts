import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { constructionSplitBandClamped } from "./constructionSplitBandClamped";

describe("constructionSplitBandClamped", () => {
  const close = (actual: readonly number[], expected: readonly number[], tolerance: number = 1e-14): void =>
    actual.forEach((x: number, k: number): void => assert.ok(Math.abs(x - expected[k]!) < tolerance, `${k}: ${x} vs ${expected[k]}`));

  test("reads two points as the smoothstep 3 t^2 - 2 t^3", () => {
    const spline = constructionSplitBandClamped([0, 1], [0, 1]);
    close(spline(0), [0, 0, 6]);
    close(spline(1), [1, 0, -6]);
    close(spline(0.5), [0.5, 1.5, 0]);
  });

  test("passes through every point with flat ends", () => {
    const x: number[] = [0, 1, 3, 4];
    const y: number[] = [0, 2, 1, 5];
    const spline = constructionSplitBandClamped(x, y);
    x.forEach((t: number, i: number): void => close([spline(t)[0]], [y[i]!]));
    close([spline(0)[1], spline(4)[1]], [0, 0]);
  });

  test("joins its pieces with continuous slope and curvature", () => {
    const spline = constructionSplitBandClamped([0, 1, 3, 4], [0, 2, 1, 5]);
    for (const knot of [1, 3]) {
      const left = spline(knot - 1e-9);
      const right = spline(knot + 1e-9);
      assert.ok(Math.abs(left[1] - right[1]) < 1e-7, `slope at ${knot}`);
      assert.ok(Math.abs(left[2] - right[2]) < 1e-6, `curvature at ${knot}`);
    }
  });

  test("reads equal values as flat", () => {
    close(constructionSplitBandClamped([0, 2, 5], [3, 3, 3])(1.5), [3, 0, 0]);
  });
});
