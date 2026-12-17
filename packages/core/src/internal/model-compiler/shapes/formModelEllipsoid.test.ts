import { nclose, vclose } from "@automovie/config";
import type { IAutoMovieModelShapeEllipsoid } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IModelSolid } from "../IModelSolid";
import { formModelEllipsoid } from "./formModelEllipsoid";

function ellipsoid(
  more: Partial<IAutoMovieModelShapeEllipsoid> = {},
): IModelSolid {
  return formModelEllipsoid({
    type: "ellipsoid",
    radii: { x: 1, y: 2, z: 3 },
    latitudes: 8,
    longitudes: 12,
    ...more,
  });
}

describe("formModelEllipsoid", () => {
  it("has its corners on the ellipsoid and its centre at the origin", () => {
    const solid: IModelSolid = ellipsoid();
    assert.equal(solid.cell!.points.length, 2 + 7 * 12);
    for (const { x, y, z } of solid.cell!.points)
      assert.ok(nclose(x ** 2 + (y / 2) ** 2 + (z / 3) ** 2, 1, 1e-12));
    assert.ok(vclose(solid.centroid, { x: 0, y: 0, z: 0 }, 1e-12));
  });

  it("nears an ellipsoid's volume from within as it is divided", () => {
    const full: number = (4 / 3) * Math.PI * 6;
    const coarse: number = ellipsoid().volume;
    const fine: number = ellipsoid({ latitudes: 24, longitudes: 48 }).volume;
    assert.ok(coarse < fine && fine < full && fine > 0.99 * full);
  });

  it("makes a whole one of three equal sectors", () => {
    const whole: number = ellipsoid({ radii: { x: 1, y: 1, z: 1 } }).volume;
    const third: number = ellipsoid({
      radii: { x: 1, y: 1, z: 1 },
      longitudes: 4,
      arc: { from: 30, to: 150 },
    }).volume;
    assert.ok(nclose(3 * third, whole, 1e-12));
  });

  it("refuses a hollow sector, one band and a flat axis", () => {
    assert.throws(() => ellipsoid({ arc: { from: 0, to: 200 } }), /not convex/);
    assert.throws(() => ellipsoid({ latitudes: 1 }), /fewer than two/);
    assert.throws(
      () => ellipsoid({ radii: { x: 1, y: 0, z: 1 } }),
      /no positive length/,
    );
  });
});
