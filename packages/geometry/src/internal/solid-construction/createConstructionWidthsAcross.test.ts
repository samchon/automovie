import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createConstructionWidthsAcross } from "./createConstructionWidthsAcross";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

describe("createConstructionWidthsAcross", () => {
  // The cylinder (R cos u, R sin u, v) at u = 0.
  const R: number = 4;
  const jet: IAutoMovieSolidSurface.IJet = {
    p: [R, 0, 0],
    u: [0, R, 0],
    v: [0, 0, 1],
    uu: [-R, 0, 0],
    uv: [0, 0, 0],
    vv: [0, 0, 0],
  };

  test("reads the ring's curvature across a curve along the axis", () => {
    assert.equal(createConstructionWidthsAcross(jet, [0, 0, 1]), 1 / R);
  });

  test("reads the ruling's zero curvature across a curve along the ring", () => {
    assert.equal(createConstructionWidthsAcross(jet, [0, 1, 0]), 0);
  });

  test("reads zero where the chart degenerates", () => {
    assert.equal(createConstructionWidthsAcross({ ...jet, v: [0, 2 * R, 0] }, [0, 0, 1]), 0);
  });
});
