import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieModelShapeDome,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { dot } from "../../vectors/vector3/dot";
import type { IModelSolid } from "../IModelSolid";
import { formModelDome } from "./formModelDome";

const BALL = { x: 0.1, y: 0.1, z: 0.1 };
const OVAL = { x: 0.1, y: 0.16, z: 0.13 };

function dome(more: Partial<IAutoMovieModelShapeDome> = {}): IModelSolid[] {
  return formModelDome({
    type: "dome",
    radii: BALL,
    wall: 0.01,
    latitude: { from: 0, to: 90 },
    latitudes: 4,
    longitudes: 16,
    ...more,
  });
}

/** Distances from the centre to the faces that turn toward or from it. */
function gauges(solids: readonly IModelSolid[]): { inner: number; outer: number }[] {
  return solids.map((solid) => {
    const middle: IAutoMovieVector3 = solid.centroid;
    const size: number = Math.hypot(middle.x, middle.y, middle.z);
    const along = solid.cell!.hull.faces.map(
      (face) => ({ turn: dot(face.normal, middle) / size, offset: face.offset }),
    );
    along.sort((a, b): number => a.turn - b.turn);
    return { inner: -along[0]!.offset, outer: along.at(-1)!.offset };
  });
}

describe("formModelDome", () => {
  it("has a cell for each sector of each band, and a hemisphere's volume", () => {
    assert.equal(dome().length, 64);
    const volume: number = dome({ latitudes: 20, longitudes: 80 }).reduce(
      (sum, cell): number => sum + cell.volume,
      0,
    );
    const exact: number = ((2 * Math.PI) / 3) * (0.1 ** 3 - 0.09 ** 3);
    assert.ok(nclose(volume / exact, 1, 0.01));
  });

  it("holds a ball a wall smaller against every face of a fitted bowl", () => {
    for (const latitude of [
      { from: 0, to: 90 },
      { from: -45, to: 0 },
    ])
      for (const { inner, outer } of gauges(
        dome({
          touch: "face",
          latitude,
          latitudes: (latitude.to - latitude.from) / 22.5,
        }),
      )) {
        assert.ok(nclose(inner, 0.09, 1e-12));
        assert.ok(nclose(outer, 0.1, 1e-12));
      }
  });

  it("is nowhere thinner than its wall on an oval, and as thin somewhere", () => {
    const walls: number[] = gauges(dome({ radii: OVAL })).map(
      ({ inner, outer }): number => outer - inner,
    );
    assert.ok(nclose(Math.min(...walls), 0.01, 1e-12));
    assert.ok(Math.max(...walls) > 0.011);
  });

  it("joins courses of one oval in one inner surface", () => {
    const bowl: IModelSolid[] = dome({ radii: OVAL });
    const cheek: IModelSolid[] = dome({
      radii: OVAL,
      latitude: { from: -22.5, to: 0 },
      latitudes: 1,
      longitudes: 4,
      arc: { from: 45, to: 135 },
    });
    const rim: IAutoMovieVector3[] = bowl.flatMap((cell) => cell.cell!.points);
    for (const cell of cheek)
      for (const point of cell.cell!.points.filter(({ y }): boolean => y === 0))
        assert.ok(rim.some((other): boolean => vclose(other, point, 1e-12)));
  });

  it("refuses a band off the sphere and a wall that fills it", () => {
    assert.throws(() => dome({ latitude: { from: 0, to: 91 } }), /none of a sphere/);
    assert.throws(() => dome({ latitude: { from: 9, to: 9 } }), /none of a sphere/);
    assert.throws(() => dome({ wall: 0.1 }), /no hollow/);
    assert.throws(() => dome({ wall: 0 }), /no hollow/);
    assert.throws(() => dome({ latitudes: 1.5 }), /no positive whole number/);
  });
});
