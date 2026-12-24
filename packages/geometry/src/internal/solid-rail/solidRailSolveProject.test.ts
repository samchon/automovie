import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { solidRailSolveProject } from "./solidRailSolveProject";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

const stretched: IAutoMovieSolidSurface.IJet = { p: [0, 0, 0], u: [2, 0, 0], v: [0, 3, 0], uu: [0, 0, 0], uv: [0, 0, 0], vv: [0, 0, 0] };

describe("solidRailSolveProject", () => {
  test("returns the chart direction of the tangent projection at unit world speed", () => {
    // The projection of (1, 1, 5) is (1, 1, 0) = (1/2) u + (1/3) v, of world length sqrt 2.
    const d = solidRailSolveProject(stretched, [1, 1, 5]);
    assert(d !== null);
    assert(Math.abs(d[0] - 1 / (2 * Math.SQRT2)) < 1e-15);
    assert(Math.abs(d[1] - 1 / (3 * Math.SQRT2)) < 1e-15);
  });

  test("refuses a normal vector and a singular chart", () => {
    assert.equal(solidRailSolveProject(stretched, [0, 0, 1]), null);
    assert.equal(solidRailSolveProject({ ...stretched, v: [4, 0, 0] }, [1, 0, 0]), null);
  });
});
