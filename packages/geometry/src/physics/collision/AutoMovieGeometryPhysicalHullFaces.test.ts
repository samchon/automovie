import assert from "node:assert/strict";
import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieGeometryPhysicalHullFaces } from "./AutoMovieGeometryPhysicalHullFaces";

function unitCube(scale: number, offset: IAutoMovieVector3): IAutoMovieVector3[] {
  const out: IAutoMovieVector3[] = [];
  for (const sx of [-1, 1])
    for (const sy of [-1, 1])
      for (const sz of [-1, 1])
        out.push({
          x: offset.x + sx * scale,
          y: offset.y + sy * scale,
          z: offset.z + sz * scale,
        });
  return out;
}

describe("AutoMovieGeometryPhysicalHullFaces", (): void => {
  test("build extracts merged convex faces across shapes and scales and returns empty faces on no-volume sets", (): void => {
    for (const scale of [1e-3, 1, 1e3]) {
      const boxPts: IAutoMovieVector3[] = [
        ...unitCube(scale, { x: 2 * scale, y: -3 * scale, z: scale }),
        { x: 2 * scale, y: -3 * scale, z: scale },
      ];
      const box: IAutoMoviePhysicalHullFaces.IHull =
        AutoMovieGeometryPhysicalHullFaces.build(boxPts);
      assert.equal(box.faces.length, 6);
      assert.equal(box.vertices.length, 8);
      assert.ok(box.faces.every((f): boolean => f.loop.length === 4));
      assert.ok(Math.abs(box.buried - scale) <= 1e-9 * scale);
      assert.ok(Math.abs(box.depth - scale) <= 1e-9 * scale);
      assert.ok(Math.abs(box.radius - Math.sqrt(3) * scale) <= 1e-9 * scale);
      assert.equal(box.edges!.length, 12);
      assert.equal(box.flat!.planes.length, 24);

      const noTables: IAutoMoviePhysicalHullFaces.IHull =
        AutoMovieGeometryPhysicalHullFaces.build(boxPts, false);
      assert.equal(noTables.faces.length, 6);
      assert.equal(noTables.flat, undefined);
      assert.equal(noTables.edges, undefined);

      const tetra: IAutoMoviePhysicalHullFaces.IHull =
        AutoMovieGeometryPhysicalHullFaces.build([
          { x: 0, y: 0, z: 0 },
          { x: scale, y: 0, z: 0 },
          { x: 0, y: scale, z: 0 },
          { x: 0, y: 0, z: scale },
        ]);
      assert.equal(tetra.faces.length, 4);
      assert.equal(tetra.vertices.length, 4);
      assert.equal(tetra.buried, 0);
    }

    const degenerateCases: readonly (readonly IAutoMovieVector3[])[] = [
      [],
      [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }],
      [
        { x: 0, y: 0, z: 0 },
        { x: 1, y: 0, z: 0 },
        { x: 2, y: 0, z: 0 },
        { x: 3, y: 0, z: 0 },
      ],
      [
        { x: 0, y: 0, z: 5 },
        { x: 2, y: 0, z: 5 },
        { x: 2, y: 3, z: 5 },
        { x: 0, y: 3, z: 5 },
      ],
    ];
    for (const flat of degenerateCases) {
      const hull: IAutoMoviePhysicalHullFaces.IHull =
        AutoMovieGeometryPhysicalHullFaces.build(flat);
      assert.equal(hull.faces.length, 0);
      assert.equal(hull.depth, 0);
      assert.equal(hull.buried, 0);
    }
  });

  test("copyHull, shift, shiftHull, mirrorX and mirrorHull preserve hull geometry without mutating sources", (): void => {
    const pts: IAutoMovieVector3[] = [
      { x: 0.2, y: -0.5, z: 0.1 },
      { x: 2.2, y: -0.5, z: 0.1 },
      { x: 2.2, y: 1.5, z: 0.1 },
      { x: 0.2, y: 1.5, z: 0.1 },
      { x: 0.7, y: 0.0, z: 1.8 },
      { x: 1.7, y: 0.5, z: 1.8 },
      { x: 1.1, y: 0.4, z: 0.6 },
    ];
    const source: IAutoMoviePhysicalHullFaces.IHull =
      AutoMovieGeometryPhysicalHullFaces.build(pts);

    const copied: IAutoMoviePhysicalHullFaces.IHull =
      AutoMovieGeometryPhysicalHullFaces.copyHull(source);
    assert.equal(copied.faces.length, source.faces.length);
    assert.equal(copied.vertices.length, source.vertices.length);
    assert.equal(copied.buried, source.buried);
    assert.notEqual(copied.vertices[0], source.vertices[0]);
    copied.vertices[0]!.x += 99;
    assert.notEqual(source.vertices[0]!.x, copied.vertices[0]!.x);

    const by: IAutoMovieVector3 = { x: 1.5, y: -2.25, z: 0.75 };
    const shiftedPts: IAutoMovieVector3[] =
      AutoMovieGeometryPhysicalHullFaces.shift(pts, by);
    assert.equal(shiftedPts[0]!.x, pts[0]!.x - by.x);
    assert.equal(shiftedPts[0]!.y, pts[0]!.y - by.y);
    assert.equal(shiftedPts[0]!.z, pts[0]!.z - by.z);

    const shiftedHull: IAutoMoviePhysicalHullFaces.IHull =
      AutoMovieGeometryPhysicalHullFaces.shiftHull(source, by);
    const rebuiltShifted: IAutoMoviePhysicalHullFaces.IHull =
      AutoMovieGeometryPhysicalHullFaces.build(shiftedPts);
    assert.equal(shiftedHull.faces.length, rebuiltShifted.faces.length);
    assert.ok(Math.abs(shiftedHull.centre.x - rebuiltShifted.centre.x) <= 1e-12);
    assert.ok(Math.abs(shiftedHull.centre.y - rebuiltShifted.centre.y) <= 1e-12);
    assert.ok(Math.abs(shiftedHull.centre.z - rebuiltShifted.centre.z) <= 1e-12);
    assert.ok(Math.abs(shiftedHull.radius - rebuiltShifted.radius) <= 1e-12);
    assert.ok(Math.abs(shiftedHull.depth - rebuiltShifted.depth) <= 1e-12);
    assert.ok(Math.abs(shiftedHull.buried - rebuiltShifted.buried) <= 1e-12);
    assert.equal(shiftedHull.edges!.length, rebuiltShifted.edges!.length);

    const mirroredPts: IAutoMovieVector3[] =
      AutoMovieGeometryPhysicalHullFaces.mirrorX(pts);
    assert.equal(mirroredPts[0]!.x, -pts[0]!.x);
    assert.equal(mirroredPts[0]!.y, pts[0]!.y);
    assert.equal(mirroredPts[0]!.z, pts[0]!.z);

    const mirroredHull: IAutoMoviePhysicalHullFaces.IHull =
      AutoMovieGeometryPhysicalHullFaces.mirrorHull(mirroredPts, source);
    const rebuiltMirrored: IAutoMoviePhysicalHullFaces.IHull =
      AutoMovieGeometryPhysicalHullFaces.build(mirroredPts);
    assert.equal(mirroredHull.faces.length, rebuiltMirrored.faces.length);
    assert.ok(Math.abs(mirroredHull.centre.x + source.centre.x) <= 1e-12);
    assert.ok(Math.abs(mirroredHull.centre.y - source.centre.y) <= 1e-12);
    assert.ok(Math.abs(mirroredHull.centre.z - source.centre.z) <= 1e-12);
    assert.ok(Math.abs(mirroredHull.radius - source.radius) <= 1e-12);
    assert.ok(Math.abs(mirroredHull.depth - source.depth) <= 1e-12);
    assert.ok(Math.abs(mirroredHull.buried - source.buried) <= 1e-12);
    for (let f: number = 0; f < source.faces.length; ++f) {
      assert.ok(
        Math.abs(mirroredHull.faces[f]!.normal.x + source.faces[f]!.normal.x) <=
          1e-12,
      );
      assert.ok(
        Math.abs(mirroredHull.faces[f]!.normal.y - source.faces[f]!.normal.y) <=
          1e-12,
      );
      assert.ok(
        Math.abs(mirroredHull.faces[f]!.normal.z - source.faces[f]!.normal.z) <=
          1e-12,
      );
      assert.ok(
        Math.abs(mirroredHull.faces[f]!.offset - source.faces[f]!.offset) <=
          1e-12,
      );
    }
  });
});
