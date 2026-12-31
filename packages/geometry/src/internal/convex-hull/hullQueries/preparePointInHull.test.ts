import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import { preparePointInHull } from "./preparePointInHull";

describe("preparePointInHull", () => {
  const p = (x: number, z: number, y: number = 0): IAutoMovieVector3 => ({ x, y, z });
  const inside = preparePointInHull([p(0, 0), p(1, 0), p(1, 1), p(0, 1)]);

  test("admits interior and boundary points of a counter-clockwise hull", () => {
    assert.equal(inside(p(0.5, 0.5)), true);
    assert.equal(inside(p(1, 0.5)), true);
    assert.equal(inside(p(0, 0)), true);
  });

  test("refuses points outside by more than rounding at any size", () => {
    for (const size of [1e-6, 1, 1e6]) {
      const at = (x: number, z: number): IAutoMovieVector3 => p(x * size, z * size);
      const within = preparePointInHull([at(0, 0), at(1, 0), at(1, 1), at(0, 1)]);
      assert.equal(within(at(1.5, 0.5)), false);
      assert.equal(within(at(0.5, -1e-12)), false);
      assert.equal(within(at(0.5, -Number.EPSILON)), true);
    }
  });

  test("uses extreme XZ half planes and reads each query coordinate once", () => {
    for (const scale of [2 ** -600, 2 ** 600, Number.MAX_VALUE]) {
      const contains = AutoMovieGeometryMath.preparePointInHull([
        p(-scale, 0), p(0, -scale), p(scale, 0), p(0, scale),
      ]);
      assert.equal(contains(p(0, 0)), true);
      assert.equal(contains(p(scale / 2, scale / 2)), true);
      assert.equal(contains(p(scale, scale)), false);
    }
    for (const n of [32, 64]) {
      const ring = Array.from({ length: n }, (_, x) => p(x, x * x));
      const contains = AutoMovieGeometryMath.preparePointInHull(ring);
      let reads = 0;
      const at = { get x() { ++reads; return n / 2; }, get z() { ++reads; return n * n / 3; }, y: 0 };
      assert.equal(contains(at), true);
      assert.equal(reads, 2);
    }
  });

  test("admits nothing for a hull of fewer than three vertices", () => {
    assert.equal(preparePointInHull([p(0, 0), p(1, 0)])(p(0.5, 0)), false);
  });
});
