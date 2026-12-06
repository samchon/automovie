import type { IAutoMovieSolidSurface } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { carrySolidBlendRailInside } from "./carrySolidBlendRailInside";

describe("carrySolidBlendRailInside", () => {
  const surface = (domain?: [number, number]): IAutoMovieSolidSurface => ({
    name: "s",
    jet: () => ({ p: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], uu: [0, 0, 0], uv: [0, 0, 0], vv: [0, 0, 0] }),
    orientation: 1,
    ...(domain === undefined ? {} : { domain }),
  });

  test("admits any interval on an unbounded surface", () => {
    assert.equal(carrySolidBlendRailInside(surface(), [-1e9, 1e9]), true);
  });

  test("admits an interval within the domain, ends included", () => {
    assert.equal(carrySolidBlendRailInside(surface([0, 10]), [0, 10]), true);
    assert.equal(carrySolidBlendRailInside(surface([0, 10]), [2, 3]), true);
  });

  test("refuses an interval past either end", () => {
    assert.equal(carrySolidBlendRailInside(surface([0, 10]), [-1, 3]), false);
    assert.equal(carrySolidBlendRailInside(surface([0, 10]), [2, 11]), false);
  });
});
