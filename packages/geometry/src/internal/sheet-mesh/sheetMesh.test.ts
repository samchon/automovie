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

  test("sheetMesh collapses triangular apex to a single vertex without degenerate triangles", (): void => {
    const triangleMesh = Sheets.sheetMesh(
      {
        outline: [
          { x: 0, y: 0, z: 0 },
          { x: 1, y: 0, z: 0 },
          { x: 0.5, y: 0, z: 1 },
        ],
      },
      0.5,
    );
    assert.ok(triangleMesh.triangles.length >= 3);
    for (let i: number = 0; i < triangleMesh.triangles.length; i += 3) {
      const a: number = triangleMesh.triangles[i]!;
      const b: number = triangleMesh.triangles[i + 1]!;
      const c: number = triangleMesh.triangles[i + 2]!;
      assert.ok(a !== b && b !== c && c !== a);
    }
    assert.ok(
      Math.abs(Sheets.measureSheetArea(triangleMesh.points, triangleMesh.triangles) - 0.5) < 1e-12,
    );
  });

  test("laySheetSurface handles empty, single, and joined forms, and joinSheets rejects non-manifold T-junctions", (): void => {
    assert.equal(Sheets.laySheetSurface([], 0.2), null);
    const panel = (x: number, z: number, hx: number, hz: number): IAutoMovieRigSolid => ({
      kind: "box",
      id: `p_${x}_${z}`,
      material: "fabric",
      transform: { position: { x, y: 0.25, z }, rotation: STILL.rotation },
      halfExtents: { x: hx, y: 0.25, z: hz },
    });
    const f1 = Sheets.sheetForm(panel(0.25, 0, 0.25, 0.002), { x: 0, y: 1, z: 0 })!;
    const f2 = Sheets.sheetForm(panel(-0.25, 0, 0.25, 0.002), { x: 0, y: 1, z: 0 })!;
    const f3 = Sheets.sheetForm(panel(0, 0.25, 0.002, 0.25), { x: 0, y: 1, z: 0 })!;
    assert.equal(Sheets.laySheetSurface([f1], 0.3)?.pieces.length, 1);
    assert.equal(Sheets.laySheetSurface([f1, f3], 0.3)?.pieces.length, 2);
    // Three panels meeting along the same vertical spine (0, y, 0) make a non-manifold edge (>2 triangles).
    assert.equal(Sheets.joinSheets([f1, f2, f3], 0.3), null);
  });

  test("metPoints and heldPoints handle planar intersections, multi-piece slab clipping, and disjoint fallback", (): void => {
    const pts: readonly IAutoMovieVector3[] = [
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 0, z: 1 },
    ];
    const tris: Uint32Array = Uint32Array.of(0, 1, 2);
    assert.deepEqual([...Sheets.metPoints(pts, tris, [{ x: 0.2, y: 0, z: 0.2 }])].sort(), [0, 1, 2]);
    assert.equal(Sheets.metPoints(pts, tris, [{ x: 5, y: 0, z: 5 }]).size, 0);

    // Two perpendicular walls joined at x = 0.25: a holding strip on wall A (z = 0) stays
    // inside wall A's thickness slab and avoids grabbing the far end of wall B (z = 0.5).
    const wallA = Sheets.sheetForm(
      {
        kind: "box",
        id: "wa",
        material: "fabric",
        transform: { position: { x: 0, y: 0.25, z: 0 }, rotation: STILL.rotation },
        halfExtents: { x: 0.25, y: 0.25, z: 0.002 },
      },
      { x: 0, y: 1, z: 0 },
    )!;
    const wallB = Sheets.sheetForm(
      {
        kind: "box",
        id: "wb",
        material: "fabric",
        transform: { position: { x: 0.25, y: 0.25, z: 0.25 }, rotation: STILL.rotation },
        halfExtents: { x: 0.002, y: 0.25, z: 0.25 },
      },
      { x: 0, y: 1, z: 0 },
    )!;
    const joined = Sheets.joinSheets([wallA, wallB], 0.3)!;
    const nearWallA = Sheets.heldPoints(joined, [
      { x: -0.2, y: 0.25, z: 0 },
      { x: 0.0, y: 0.25, z: 0 },
    ]);
    assert.ok(nearWallA.length > 0);
    assert.ok(nearWallA.every((idx: number): boolean => joined.points[idx]!.z <= 0.01));

    // Disjoint shape beside the sheet falls back to the nearest vertex to each corner.
    const fallback = Sheets.heldPoints(joined, [{ x: -10, y: 0.25, z: 0 }]);
    assert.equal(fallback.length, 1);
  });

  test("layPieces handles overlays, disconnected pieces, and non-zero open seam gaps", (): void => {
    // Patch overlay sewn onto outer face of front, plus a disconnected pocket placed beside it.
    const withOverlay = Sheets.layPieces(
      {
        flat: [
          { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 },
          { x: 0, y: 0 }, { x: 0.4, y: 0 }, { x: 0.4, y: 0.4 },
          { x: 0, y: 0 }, { x: 0.2, y: 0 }, { x: 0.2, y: 0.2 },
        ],
        panels: ["front", "front", "front", "front", "patch", "patch", "patch", "loose", "loose", "loose"],
        particles: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
        overlays: [{ id: "patch", above: [4, 5], below: [0, 1], side: "outer" }],
      },
      0.02,
    );
    // Patch lies at +apart/2 above front (level 0), and loose lies to the right of x = 1.
    assert.ok(Math.abs(withOverlay.positions[3 * 4 + 1]! - 0.01) < 1e-12);
    assert.ok(withOverlay.positions[3 * 7]! >= 1.02 - 1e-12);

    // One piece stitched to itself across opposite edges (a tube): the seam stays open in the
    // flat layout with gap.distance equal to the panel width (1.0 m).
    const tube = Sheets.layPieces(
      {
        flat: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }],
        panels: ["sleeve", "sleeve", "sleeve", "sleeve"],
        particles: [0, 0, 1, 1],
      },
      0.01,
    );
    assert.ok(Math.abs(tube.gap.distance - 1) < 1e-12);
    assert.equal(tube.gap.piece, "sleeve");
  });
});
