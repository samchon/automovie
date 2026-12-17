import { nclose } from "@automovie/config";
import type {
  IAutoMovieModelShapeExtrusion,
  IAutoMovieProfilePoint,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IModelSolid } from "../IModelSolid";
import { formModelExtrusion } from "./formModelExtrusion";

function rectangle(half: number, x: number = 0): IAutoMovieProfilePoint[] {
  return [
    { x: x - half, y: -half },
    { x: x + half, y: -half },
    { x: x + half, y: half },
    { x: x - half, y: half },
  ];
}

function extrude(
  outer: IAutoMovieModelShapeExtrusion["outer"],
  holes?: IAutoMovieModelShapeExtrusion["holes"],
  depth: number = 2,
): IModelSolid[] {
  return formModelExtrusion({ type: "extrusion", outer, holes, depth });
}

function volume(solids: readonly IModelSolid[]): number {
  return solids.reduce((sum, solid): number => sum + solid.volume, 0);
}

/** Whether a point of the plane lies inside one of the pieces. */
function covered(solids: readonly IModelSolid[], x: number, y: number): boolean {
  return solids.some((solid): boolean =>
    solid.cell!.hull.faces.every(
      ({ normal, offset }): boolean => normal.x * x + normal.y * y < offset,
    ),
  );
}

describe("formModelExtrusion", () => {
  it("is one prism on both sides of the plane for a convex outline", () => {
    const solids: IModelSolid[] = extrude(rectangle(1).reverse());
    assert.equal(solids.length, 1);
    assert.ok(nclose(volume(solids), 8, 1e-12));
    assert.ok(nclose(solids[0]!.centroid.z, 0, 1e-12));
  });

  it("cuts a U into three pieces and leaves its notch open", () => {
    const solids: IModelSolid[] = extrude([
      { x: 2, y: 2 },
      { x: 2, y: -2 },
      { x: 4, y: -2 },
      { x: 4, y: 4 },
      { x: -4, y: 4 },
      { x: -4, y: -2 },
      { x: -2, y: -2 },
      { x: -2, y: 2 },
    ]);
    assert.equal(solids.length, 3);
    assert.ok(nclose(volume(solids), 2 * (48 - 16), 1e-12));
    assert.ok(!covered(solids, 0, 0));
    assert.ok(covered(solids, 3, 0.1));
  });

  it("keeps two holes open and the rest of the area whole", () => {
    const solids: IModelSolid[] = extrude(
      rectangle(5),
      [rectangle(1, -2), rectangle(1, 2)],
      1,
    );
    assert.ok(nclose(volume(solids), 100 - 8, 1e-12));
    for (const x of [-2, 2]) assert.ok(!covered(solids, x, 0.1));
    assert.ok(covered(solids, 0.1, 4.2));
    // Each of the fourteen triangles alone would be a piece.
    assert.ok(solids.length < 12);
  });

  it("surrounds a round opening by its polygon's area", () => {
    const solids: IModelSolid[] = extrude(
      rectangle(2),
      [
        [
          {
            center: { x: 0, y: 0 },
            radii: { x: 1, y: 0.5 },
            from: 0,
            to: 360,
            segments: 16,
          },
        ],
      ],
      1,
    );
    assert.ok(
      nclose(volume(solids), 16 - 8 * 0.5 * Math.sin(Math.PI / 8), 1e-12),
    );
    assert.ok(!covered(solids, 0.9, 0));
  });

  it("loses no area on straight edges with corners along them", () => {
    const solids: IModelSolid[] = extrude(
      [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 2, y: 0 },
        { x: 3, y: 0 },
        { x: 3, y: 3 },
        { x: 2, y: 3 },
        { x: 2, y: 1 },
        { x: 0, y: 1 },
      ],
      undefined,
      1,
    );
    assert.ok(nclose(volume(solids), 5, 1e-12));
  });

  it("refuses what bounds no region", () => {
    assert.throws(() => extrude(rectangle(1), undefined, 0));
    assert.throws(() =>
      extrude([
        { x: 0, y: 0 },
        { x: 1, y: 1 },
        { x: 1, y: 0 },
        { x: 0, y: 1 },
      ]),
    );
    assert.throws(() => extrude(rectangle(1), [rectangle(0.5, 3)]));
    assert.throws(() => extrude([{ part: "a" }, ...rectangle(1)]), /not placed/);
  });
});
