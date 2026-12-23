import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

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

  test("admits nothing for a hull of fewer than three vertices", () => {
    assert.equal(preparePointInHull([p(0, 0), p(1, 0)])(p(0.5, 0)), false);
  });
});
