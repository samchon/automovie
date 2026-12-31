import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareHullSide } from "./prepareHullSide";

describe("prepareHullSide", () => {
  const p = (x: number, z: number, y: number = 0): IAutoMovieVector3 => ({ x, y, z });

  test("is positive left of the edge in x-z, as z is to x", () => {
    const { side } = prepareHullSide([p(0, 0), p(2, 0)]);
    assert.equal(side(0, 1, 1, 3), 6);
    assert.equal(side(0, 1, 1, -1), -2);
    const on = p(5, 0, 9);
    assert.equal(side(0, 1, on.x, on.z), 0);
  });
});
