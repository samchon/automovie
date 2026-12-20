import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { planarCross } from "./planarCross";

const p = (x: number, y: number): IAutoMoviePlanarPoint => ({ x, y });

describe("planarCross", () => {
  test("gives twice the signed area of the triangle and zero for collinear points", () => {
    // Legs 2 along x and 3 along y from (1, 1): area 3, doubled 6.
    assert.equal(planarCross(p(1, 1), p(3, 1), p(1, 4)), 6);
    assert.equal(planarCross(p(1, 1), p(1, 4), p(3, 1)), -6);
    assert.equal(planarCross(p(1, 1), p(3, 1), p(4, 1)), 0);
  });
});
