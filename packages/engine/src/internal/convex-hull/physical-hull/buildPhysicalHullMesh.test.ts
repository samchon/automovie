import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { buildPhysicalHullFaces } from "./buildPhysicalHullFaces";
import { buildPhysicalHullMesh } from "./buildPhysicalHullMesh";
import { physicalHullPlanes } from "./physicalHullPlanes";
import { physicalHullTriangles } from "./physicalHullTriangles";

describe("buildPhysicalHullMesh", () => {
  test("tracks surviving triangles, adjacency and discarded interior points", () => {
    const cube: IAutoMovieVector3[] = [0, 1].flatMap((x: number) =>
      [0, 1].flatMap((y: number) => [0, 1].map((z: number) => ({ x, y, z }))),
    );
    const points: IAutoMovieVector3[] = [...cube, { x: 0.5, y: 0.5, z: 0.25 }];
    const mesh = buildPhysicalHullMesh(points, 1e-9);
    assert.equal(mesh.faces.length, 12);
    assert.equal(mesh.triangles.length, 36);
    assert.deepEqual(mesh.discarded, [8]);
    for (const face of mesh.faces) {
      assert.equal(face.alive, true);
      for (let e: number = 0; e < 3; ++e) assert.ok(face.neighbours[e] !== null);
    }
  });

  test("dual-graph coplanar face merging matches physicalHullPlanes on a lofted prism", () => {
    // 3 rings x 8 points: curved quad sides plus two 8-gon end caps.
    const points: IAutoMovieVector3[] = [];
    for (const [y, r] of [
      [0, 0.08],
      [0.15, 0.1],
      [0.3, 0.07],
    ] as const) {
      for (let k: number = 0; k < 8; ++k) {
        const theta: number = (k * Math.PI) / 4;
        points.push({ x: r * Math.cos(theta), y, z: r * Math.sin(theta) });
      }
    }
    const hull = buildPhysicalHullFaces(points, true);
    let maxSq: number = 0;
    for (let i: number = 0; i < points.length; ++i)
      for (let j: number = i + 1; j < points.length; ++j) {
        const dx: number = points[j]!.x - points[i]!.x;
        const dy: number = points[j]!.y - points[i]!.y;
        const dz: number = points[j]!.z - points[i]!.z;
        const sq: number = dx * dx + dy * dy + dz * dz;
        if (sq > maxSq) maxSq = sq;
      }
    const extent: number = Math.sqrt(maxSq);
    const tol: number = 1e-9 * extent;
    const ref = physicalHullPlanes(
      points,
      extent,
      tol,
      physicalHullTriangles(points, tol),
      false,
    )!;
    assert.equal(hull.faces.length, ref.faces.length);
    for (let f: number = 0; f < hull.faces.length; ++f) {
      assert.equal(hull.faces[f]!.loop.length, ref.faces[f]!.loop.length);
      assert.ok(Math.abs(hull.faces[f]!.offset - ref.faces[f]!.offset) < 1e-15);
      for (let k: number = 0; k < hull.faces[f]!.loop.length; ++k)
        assert.equal(hull.faces[f]!.loop[k], points[ref.faces[f]!.loop[k]!]!);
    }
  });
});
