import type {
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometrySheetMeshOperations as Sheets } from "../../index";

const STILL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

describe("AutoMovieGeometrySheetMeshOperations", (): void => {
  test("thinnestFace and sheetForm recover thickness, area, and reject round or normal-aligned solids", (): void => {
    const slab: IAutoMovieRigSolid = {
      kind: "box",
      id: "panel",
      material: "fabric",
      transform: STILL,
      halfExtents: { x: 0.5, y: 0.002, z: 0.25 },
    };
    const thin = Sheets.thinnestFace(slab);
    assert.ok(thin !== null);
    assert.ok(Math.abs(thin.thickness - 0.004) < 1e-12);
    assert.ok(Math.abs(Math.abs(thin.normal.y) - 1) < 1e-12);

    const form = Sheets.sheetForm(slab, { x: 1, y: 0, z: 0 });
    assert.ok(form !== null);
    assert.ok(Math.abs(form.area - 0.5) < 1e-12);
    assert.equal(Sheets.sheetForm(slab, { x: 0, y: 1, z: 0 }), null);

    const sphere: IAutoMovieRigSolid = {
      kind: "sphere",
      id: "ball",
      material: "rubber",
      transform: STILL,
      radius: 0.1,
    };
    assert.equal(Sheets.thinnestFace(sphere), null);
  });

  test("sheetMesh and layFlatSheet triangulate within cell length and preserve area", (): void => {
    const slab: IAutoMovieRigSolid = {
      kind: "box",
      id: "cloth",
      material: "fabric",
      transform: STILL,
      halfExtents: { x: 0.4, y: 0.001, z: 0.3 },
    };
    const form = Sheets.sheetForm(slab, { x: 1, y: 0, z: 0 })!;
    const surface = Sheets.layFlatSheet(form, 0.25);
    assert.equal(surface.pieces.length, 1);
    const area: number = Sheets.measureSheetArea(
      surface.points,
      surface.pieces[0]!.triangles,
    );
    assert.ok(Math.abs(area - 0.48) < 1e-12);

    const carry = Sheets.carryingPoints(
      surface.points,
      surface.pieces[0]!.triangles,
      { x: 0, y: 0.05, z: 0 },
    );
    const weightSum: number = carry.reduce(
      (sum: number, item): number => sum + item.weight,
      0,
    );
    assert.ok(Math.abs(weightSum - 1) < 1e-12);

    const held = Sheets.heldPoints(surface, [
      { x: -0.4, y: 0, z: -0.3 },
      { x: 0.4, y: 0, z: -0.3 },
    ]);
    assert.ok(held.length >= 2);
  });

  test("joinSheets stitches perpendicular wall panels into a single oriented manifold and rejects disconnected ones", (): void => {
    const wallA: IAutoMovieRigSolid = {
      kind: "box",
      id: "a",
      material: "fabric",
      transform: { position: { x: 0, y: 0.25, z: 0 }, rotation: STILL.rotation },
      halfExtents: { x: 0.25, y: 0.25, z: 0.002 },
    };
    const wallB: IAutoMovieRigSolid = {
      kind: "box",
      id: "b",
      material: "fabric",
      transform: { position: { x: 0.25, y: 0.25, z: 0.25 }, rotation: STILL.rotation },
      halfExtents: { x: 0.002, y: 0.25, z: 0.25 },
    };
    const formA = Sheets.sheetForm(wallA, { x: 0, y: 1, z: 0 })!;
    const formB = Sheets.sheetForm(wallB, { x: 0, y: 1, z: 0 })!;
    const joined = Sheets.joinSheets([formA, formB], 0.3);
    assert.ok(joined !== null);
    assert.equal(joined.pieces.length, 2);
    const totalArea: number = joined.pieces.reduce(
      (sum: number, piece): number =>
        sum + Sheets.measureSheetArea(joined.points, piece.triangles),
      0,
    );
    assert.ok(Math.abs(totalArea - 0.5) < 1e-9);

    const farWall: IAutoMovieRigSolid = {
      kind: "box",
      id: "far",
      material: "fabric",
      transform: { position: { x: 5, y: 0.25, z: 5 }, rotation: STILL.rotation },
      halfExtents: { x: 0.25, y: 0.25, z: 0.002 },
    };
    const formFar = Sheets.sheetForm(farWall, { x: 0, y: 1, z: 0 })!;
    assert.equal(Sheets.joinSheets([formA, formFar], 0.3), null);
  });

  test("layPieces folds two sewn panels over their shared seam with zero open gap", (): void => {
    const laid = Sheets.layPieces(
      {
        flat: [
          { x: 0, y: 0 },
          { x: 1, y: 0 },
          { x: 1, y: 1 },
          { x: 0, y: 1 },
          { x: 0, y: 0 },
          { x: 1, y: 0 },
          { x: 1, y: 1 },
          { x: 0, y: 1 },
        ],
        panels: ["front", "front", "front", "front", "back", "back", "back", "back"],
        particles: [0, 1, 2, 3, 1, 0, 3, 2],
      },
      0.01,
    );
    assert.equal(laid.positions.length, 24);
    assert.ok(laid.gap.distance < 1e-12);
  });

  test("bendingCellLength computes half the gravito-elastic bending length", (): void => {
    const cell: number = Sheets.bendingCellLength(8e-4, 0.1, 10);
    // (8e-4 / 1)^(1/3) / 2 = 0.09283177667... / 2
    assert.ok(Math.abs(cell - Math.cbrt(8e-4) / 2) < 1e-12);
    const point: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    assert.deepEqual(
      Sheets.flatOf({ along: { x: 1, y: 0, z: 0 }, across: { x: 0, y: 0, z: 1 } }, point),
      point,
    );
  });
});
