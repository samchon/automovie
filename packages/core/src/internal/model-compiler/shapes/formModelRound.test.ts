import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieModelShapeTube,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { prepareCompose } from "../../rigid-transforms/rigidTransform/prepareCompose";
import type { IModelSolid } from "../IModelSolid";
import { MODEL_ORIGIN } from "../MODEL_ORIGIN";
import { formModelRound } from "./formModelRound";
import { formModelTube } from "./formModelTube";

function tube(
  inner: number,
  segments: number,
  more: Partial<IAutoMovieModelShapeTube> = {},
): IModelSolid[] {
  return formModelTube({
    type: "tube",
    stations: [
      { y: 0, outer: 2, inner },
      { y: 3, outer: 2, inner },
    ],
    segments,
    ...more,
  });
}

/** A cell's corners where the part has them. */
function corners(solid: IModelSolid): IAutoMovieVector3[] {
  return solid.cell!.points.map(
    (position): IAutoMovieVector3 =>
      prepareCompose(solid.local)({
        position,
        rotation: MODEL_ORIGIN.rotation,
      }).position,
  );
}

function volume(solids: readonly IModelSolid[]): number {
  return solids.reduce((sum, solid): number => sum + solid.volume, 0);
}

/** Area of a regular polygon by the distance of its corners. */
function polygon(radius: number, sides: number): number {
  return (sides / 2) * radius ** 2 * Math.sin((2 * Math.PI) / sides);
}

describe("formModelRound", () => {
  it("fills the wall between two regular prisms", () => {
    const solids: IModelSolid[] = tube(1, 12);
    assert.equal(solids.length, 12);
    assert.ok(nclose(volume(solids), 3 * (polygon(2, 12) - polygon(1, 12)), 1e-12));
  });

  it("sets each sector's corners a step on from +X toward +Z", () => {
    const solids: IModelSolid[] = tube(1, 12);
    solids.forEach((solid, k): void => {
      const angle: number = (k * Math.PI) / 6;
      for (const end of [angle, angle + Math.PI / 6])
        assert.ok(
          corners(solid).some((point): boolean =>
            vclose(
              point,
              { x: 2 * Math.cos(end), y: 3, z: 2 * Math.sin(end) },
              1e-12,
            ),
          ),
        );
    });
  });

  it("searches one hull for the equal sectors of a section", () => {
    const solids: IModelSolid[] = tube(1, 12);
    for (const solid of solids) assert.equal(solid.cell, solids[0]!.cell);
  });

  it("makes one solid of a whole circle without a bore", () => {
    const solids: IModelSolid[] = tube(0, 8);
    assert.equal(solids.length, 1);
    assert.ok(nclose(volume(solids), 3 * polygon(2, 8), 1e-12));
  });

  it("closes a circle whose ends rounding keeps from a whole turn", () => {
    // 63.6 + 360 - 63.6 rounds one bit below 360.
    for (const from of [63.6, -0.1, 270 - 180 / 7, 630 - 180 / 11]) {
      const solids: IModelSolid[] = tube(0, 7, { arc: { from, to: from + 360 } });
      assert.equal(solids.length, 1);
      assert.ok(nclose(volume(solids), 3 * polygon(2, 7), 1e-12));
    }
  });

  it("puts the middles of the faces on the radii when asked", () => {
    for (const solid of tube(1, 8, { radii: "face" })) {
      const outer: number[] = corners(solid).map(({ x, z }): number =>
        Math.hypot(x, z),
      );
      assert.ok(
        nclose(Math.max(...outer) * Math.cos(Math.PI / 8), 2, 1e-12),
      );
    }
  });

  it("covers only its arc", () => {
    const solids: IModelSolid[] = tube(1, 3, { arc: { from: 0, to: 90 } });
    for (const solid of solids)
      for (const { x, z } of corners(solid))
        assert.ok(x > -1e-12 && z > -1e-12);
  });

  it("refuses a sector of half a turn or more", () => {
    for (const radii of ["vertex", "face"] as const)
      for (const [segments, to] of [
        [1, 180],
        [1, 270],
        [2, 360],
      ] as const)
        assert.throws(
          () => tube(1, segments, { radii, arc: { from: 0, to } }),
          /half a circle/,
        );
  });

  it("refuses an arc that is no part of a circle and a negative radius", () => {
    for (const arc of [
      { from: 10, to: 10 },
      { from: 90, to: 0 },
      { from: 0, to: 361 },
      { from: 0, to: Number.NaN },
    ])
      assert.throws(() => tube(1, 8, { arc }), /no part of a circle/);
    assert.throws(
      () =>
        formModelRound(
          { segments: 8 },
          [
            [
              { x: -1, y: 0 },
              { x: 1, y: 0 },
              { x: 0, y: 1 },
            ],
          ],
          false,
        ),
      /negative/,
    );
    assert.throws(() => tube(3, 8), /exceeds the outer/);
  });
});
