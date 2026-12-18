import { nclose } from "@automovie/config";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IModelSolid } from "../IModelSolid";
import { formModelStone } from "./formModelStone";

const SEED: string = "8b3702c591f41a6d";

function stone(diameter: number, seed: string = SEED): IModelSolid {
  return formModelStone({ type: "stone", diameter, seed });
}

function range(solid: IModelSolid, axis: "x" | "y" | "z"): [number, number] {
  const values: number[] = solid.cell!.points.map((point): number => point[axis]);
  return [Math.min(...values), Math.max(...values)];
}

describe("formModelStone", () => {
  it("is as wide as its diameter along X and nowhere wider in plan", () => {
    const solid: IModelSolid = stone(0.5);
    const [left, right] = range(solid, "x");
    const [back, front] = range(solid, "z");
    assert.ok(nclose(left, -0.25, 1e-12) && nclose(right, 0.25, 1e-12));
    assert.ok(nclose(back + front, 0, 1e-12));
    for (const a of solid.cell!.points)
      for (const b of solid.cell!.points)
        assert.ok(Math.hypot(a.x - b.x, a.z - b.z) <= 0.5 + 1e-12);
  });

  it("rests on a flat face under its centre of mass", () => {
    const solid: IModelSolid = stone(0.5);
    assert.ok(nclose(range(solid, "y")[0], 0, 1e-12));
    const base = solid.cell!.hull.faces.find(
      ({ normal }): boolean => normal.y < -0.999999,
    )!;
    const { x, z } = solid.centroid;
    const turns: number[] = base.loop.map((a, i): number => {
      const b: IAutoMovieVector3 = base.loop[(i + 1) % base.loop.length]!;
      return Math.sign((b.x - a.x) * (z - a.z) - (b.z - a.z) * (x - a.x));
    });
    assert.equal(new Set(turns).size, 1);
  });

  it("keeps one outline at every size and another for another seed", () => {
    assert.ok(nclose(stone(1).volume / stone(0.5).volume, 8, 1e-12));
    assert.ok(
      !nclose(
        range(stone(0.5), "y")[1],
        range(stone(0.5, "8b3702c591f41a6e"), "y")[1],
        1e-6,
      ),
    );
  });

  it("holds no point inside itself", () => {
    const solid: IModelSolid = stone(0.5);
    for (const point of solid.cell!.points)
      assert.ok(
        solid.cell!.hull.faces.some(
          ({ normal, offset }): boolean =>
            nclose(
              normal.x * point.x + normal.y * point.y + normal.z * point.z,
              offset,
              1e-9,
            ),
        ),
      );
  });

  it("refuses a diameter of zero", () => {
    assert.throws(() => stone(0), /no positive length/);
  });
});
