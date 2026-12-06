import type { IAutoMovieSolidSurface } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidRailSection } from "./solidRailSection";

/* The plane z = 0 charted by x and y, with x bounded to the domain. */
const plane = (domain: [number, number]): IAutoMovieSolidSurface => ({
  name: "plane",
  orientation: 1,
  domain,
  jet: (u: number, v: number): IAutoMovieSolidSurface.IJet => ({ p: [u, v, 0], u: [1, 0, 0], v: [0, 1, 0], uu: [0, 0, 0], uv: [0, 0, 0], vv: [0, 0, 0] }),
});

describe("solidRailSection", () => {
  test("meets the plane through the anchor at the width", () => {
    // The plane x + y = 0 through (1, 1, 0) cuts the circle of radius 1 about it at (1 +- 1/sqrt 2, 1 -+ 1/sqrt 2).
    const m: [number, number, number] = [Math.SQRT1_2, Math.SQRT1_2, 0];
    const x = solidRailSection(plane([-100, 100]), [1.5, 0.5], [1, 1, 0], m, 1);
    assert(x !== null);
    assert(Math.abs(x[0] - (1 + Math.SQRT1_2)) < 1e-12 && Math.abs(x[1] - (1 - Math.SQRT1_2)) < 1e-12);
  });
});
