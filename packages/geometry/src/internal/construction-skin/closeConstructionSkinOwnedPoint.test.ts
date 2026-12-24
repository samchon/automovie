import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { requireGeometryValue } from "../test/engine/geometry/requireGeometryValue";
import { readMissingGeometryRefusal } from "../test/engine/geometry/readMissingGeometryRefusal";
import { closeConstructionSkinOwnedPoint } from "./closeConstructionSkinOwnedPoint";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

describe("closeConstructionSkinOwnedPoint", () => {
  const jet: IAutoMovieSolidSurface["jet"] = () => ({
    success: true,
    value: {
      p: [0, 0, 0],
      u: [0, 0, 1],
      v: [0, 0, 0],
      uu: [0, 0, 0],
      uv: [0, 0, 0],
      vv: [0, 0, 0],
    },
  });

  test("replays the tip through the surface's point reader at phase zero", () => {
    let gets: number = 0;
    const surface: IAutoMovieSolidSurface = {
      name: "tip",
      orientation: 1,
      jet,
      get point(): NonNullable<IAutoMovieSolidSurface["point"]> {
        ++gets;
        return function (this: IAutoMovieSolidSurface, u, v) {
          assert.equal(this, surface);
          return { success: true, value: [u, v, 7] };
        };
      },
    };
    const point: AutoMovieVector3Tuple = requireGeometryValue(closeConstructionSkinOwnedPoint(surface, 3));
    // Zero tolerance for a direct projection of station, phase and a constant.
    assert.ok(Object.is(point[0], 3));
    assert.ok(Object.is(point[1], 0));
    assert.ok(Object.is(point[2], 7));
    assert.equal(gets, 1);
  });

  test("refuses a surface without a point reader", () => {
    const refused = closeConstructionSkinOwnedPoint({ name: "tip", orientation: 1, jet }, 3);
    assert.match(readMissingGeometryRefusal(refused), /An owned original cap requires its surface Point0 reader\./);
    assert.ok(!refused.success);
    assert.equal(refused.errors[0]?.path, "$input.surface.point");
  });
});
