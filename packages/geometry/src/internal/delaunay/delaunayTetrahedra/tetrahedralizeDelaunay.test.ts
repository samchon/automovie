import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { orient3d } from "../../binary64/orient3d";
import { prepareDelaunayCircumscribesImplementation } from "./prepareDelaunayCircumscribesImplementation";
import { tetrahedralizeDelaunay } from "./tetrahedralizeDelaunay";

/** Six times a tetrahedron's signed volume, by the 3x3 determinant. */
const volume6 = (
  p: readonly IAutoMovieVector3[],
  [a, b, c, d]: readonly number[],
): number => {
  const u = [p[b!]!.x - p[a!]!.x, p[b!]!.y - p[a!]!.y, p[b!]!.z - p[a!]!.z];
  const v = [p[c!]!.x - p[a!]!.x, p[c!]!.y - p[a!]!.y, p[c!]!.z - p[a!]!.z];
  const w = [p[d!]!.x - p[a!]!.x, p[d!]!.y - p[a!]!.y, p[d!]!.z - p[a!]!.z];
  return (
    u[0]! * (v[1]! * w[2]! - v[2]! * w[1]!) -
    u[1]! * (v[0]! * w[2]! - v[2]! * w[0]!) +
    u[2]! * (v[0]! * w[1]! - v[1]! * w[0]!)
  );
};

const cube: IAutoMovieVector3[] = [0, 1, 2, 3, 4, 5, 6, 7].map((i: number) => ({
  x: i & 1,
  y: (i >> 1) & 1,
  z: (i >> 2) & 1,
}));

describe("tetrahedralizeDelaunay", () => {
  test("returns the one tetrahedron of four points, positively oriented", () => {
    const corner = cube.filter((_, i: number) => i === 0 || i === 1 || i === 2 || i === 4);
    const mesh = tetrahedralizeDelaunay(corner);
    assert.equal(mesh.tetrahedra.length, 1);
    assert.deepStrictEqual([...mesh.tetrahedra[0]!].sort(), [0, 1, 2, 3]);
    assert.ok(volume6(mesh.points, mesh.tetrahedra[0]!) > 0);
  });

  test("splits a simplex at an interior point into four that keep its volume", () => {
    const corners: IAutoMovieVector3[] = [
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 0, z: 1 },
    ];
    const mesh = tetrahedralizeDelaunay([...corners, { x: 0.25, y: 0.25, z: 0.25 }]);
    assert.equal(mesh.tetrahedra.length, 4);
    const total: number = mesh.tetrahedra.reduce(
      (sum: number, t) => sum + Math.abs(volume6(mesh.points, t)) / 6,
      0,
    );
    assert.ok(Math.abs(total - 1 / 6) <= 1e-12);
  });

  test("tiles the unit cube's 8 cospherical corners with strictly positive tetrahedra and zero joggle", () => {
    const mesh = tetrahedralizeDelaunay(cube);
    assert.deepStrictEqual(mesh.points, cube);
    assert.ok(mesh.tetrahedra.length >= 5);
    for (const t of mesh.tetrahedra) {
      const a = mesh.points[t[0]]!;
      const b = mesh.points[t[1]]!;
      const c = mesh.points[t[2]]!;
      const d = mesh.points[t[3]]!;
      assert.ok(
        orient3d(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, d.x, d.y, d.z) < 0,
      );
      const inside = prepareDelaunayCircumscribesImplementation(mesh.points, t);
      for (let i: number = 0; i < mesh.points.length; ++i) {
        assert.equal(inside(mesh.points[i]!), false);
      }
    }
    const volumes = mesh.tetrahedra.map((t) => volume6(mesh.points, t) / 6);
    assert.ok(volumes.every((v: number) => v > 0));
    assert.ok(Math.abs(volumes.reduce((s: number, v: number) => s + v, 0) - 1) <= 1e-12);
  });

  test("preserves exact coordinates with zero joggle perturbation", () => {
    const scaled = cube.map((p) => ({ x: 4 * p.x, y: 4 * p.y, z: -4 * p.z }));
    const mesh = tetrahedralizeDelaunay(scaled);
    assert.deepStrictEqual(mesh.points, scaled);
    const total: number = mesh.tetrahedra.reduce(
      (sum: number, t) => sum + volume6(mesh.points, t) / 6,
      0,
    );
    assert.ok(Math.abs(total - 64) <= 1e-11);
  });

  test("handles inverted circumsphere queries and is deterministic", () => {
    const pts: IAutoMovieVector3[] = [
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 0, z: 1 },
    ];
    const invertedInside = prepareDelaunayCircumscribesImplementation(pts, [0, 1, 2, 3]);
    assert.equal(invertedInside({ x: 0.5, y: 0.5, z: 0.5 }), true);
    assert.equal(invertedInside({ x: 1, y: 1, z: 1 }), false);
    assert.equal(invertedInside({ x: 2, y: 0, z: 0 }), false);
    assert.deepStrictEqual(tetrahedralizeDelaunay(cube), tetrahedralizeDelaunay(cube));
  });

  test("tetrahedralizes a 64-point 3D point cloud with exact positive orientation and empty circumspheres", () => {
    const cloud: IAutoMovieVector3[] = [];
    for (let k: number = 0; k < 4; ++k)
      for (let j: number = 0; j < 4; ++j)
        for (let i: number = 0; i < 4; ++i) {
          const idx: number = k * 16 + j * 4 + i;
          cloud.push({
            x: i + ((idx * 7) % 13) * 0.01,
            y: j + ((idx * 11) % 17) * 0.01,
            z: k + ((idx * 5) % 19) * 0.01,
          });
        }
    const mesh = tetrahedralizeDelaunay(cloud);
    assert.equal(mesh.points.length, 64);
    // The tetrahedra fill the hull: every triangle of one alone has the whole cloud on its inner side.
    const alone: Map<string, readonly number[]> = new Map();
    for (const [a, b, c, d] of mesh.tetrahedra)
      for (const face of [[a, c, b], [a, b, d], [b, c, d], [a, d, c]]) {
        const key: string = [...face].sort((one: number, two: number): number => one - two).join();
        if (!alone.delete(key)) alone.set(key, face);
      }
    const origin: IAutoMovieVector3 = { x: 1.5, y: 1.5, z: 1.5 };
    let hull: number = 0;
    for (const face of alone.values()) {
      const [a, b, c] = face.map((index: number): IAutoMovieVector3 => mesh.points[index]!) as [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
      for (const p of mesh.points)
        assert.ok(orient3d(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, p.x, p.y, p.z) >= 0, `a point lies beyond ${face.join()}`);
      hull -= volume6([a, b, c, origin], [0, 1, 2, 3]);
    }
    const filled: number = mesh.tetrahedra.reduce((sum: number, t): number => sum + volume6(mesh.points, t), 0);
    assert.ok(Math.abs(filled - hull) <= 1e-11, `${filled / 6} of ${hull / 6}`);
    for (const t of mesh.tetrahedra) {
      const a = mesh.points[t[0]]!;
      const b = mesh.points[t[1]]!;
      const c = mesh.points[t[2]]!;
      const d = mesh.points[t[3]]!;
      assert.ok(
        orient3d(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, d.x, d.y, d.z) < 0,
      );
      const inside = prepareDelaunayCircumscribesImplementation(mesh.points, t);
      for (let i: number = 0; i < mesh.points.length; ++i)
        assert.equal(inside(mesh.points[i]!), false);
    }
  });

  test("uses adjacency walk and cavity BFS instead of O(n^2) full scans and handles cospherical integer lattices", () => {
    // 1. Exact cospherical 3x3x3 integer lattice (27 points, many cospherical 8-point cells):
    // verifies zero-joggle cospherical expansion, positive orientation, empty circumspheres, and volume = 8.
    const lattice: IAutoMovieVector3[] = [];
    for (let k: number = 0; k < 3; ++k)
      for (let j: number = 0; j < 3; ++j)
        for (let i: number = 0; i < 3; ++i)
          lattice.push({ x: i, y: j, z: k });
    const latMesh = tetrahedralizeDelaunay(lattice);
    let latVol6: number = 0;
    for (const t of latMesh.tetrahedra) {
      const a = latMesh.points[t[0]]!;
      const b = latMesh.points[t[1]]!;
      const c = latMesh.points[t[2]]!;
      const d = latMesh.points[t[3]]!;
      assert.ok(orient3d(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, d.x, d.y, d.z) < 0);
      latVol6 += volume6(latMesh.points, t);
      const inside = prepareDelaunayCircumscribesImplementation(latMesh.points, t);
      for (let i: number = 0; i < latMesh.points.length; ++i)
        assert.equal(inside(latMesh.points[i]!), false);
    }
    assert.ok(Math.abs(latVol6 / 6 - 8) <= 1e-11, `lattice volume ${latVol6 / 6}`);

    // 2. Duplicate point is ignored cleanly without creating zero-volume tetrahedra.
    const withDup = tetrahedralizeDelaunay([...cube, { x: 0, y: 0, z: 0 }, { x: 0.5, y: 0.5, z: 0.5 }]);
    let dupVol6: number = 0;
    for (const t of withDup.tetrahedra) dupVol6 += volume6(withDup.points, t);
    assert.ok(Math.abs(dupVol6 / 6 - 1) <= 1e-11);

    // 3. Work-count guard on 125-point perturbed grid: old O(n^2) scan runs >200,000 Math.abs predicate ops.
    const cloud125: IAutoMovieVector3[] = [];
    for (let k: number = 0; k < 5; ++k)
      for (let j: number = 0; j < 5; ++j)
        for (let i: number = 0; i < 5; ++i) {
          const idx: number = k * 25 + j * 5 + i;
          cloud125.push({
            x: i + ((idx * 7) % 13) * 0.01,
            y: j + ((idx * 11) % 17) * 0.01,
            z: k + ((idx * 5) % 19) * 0.01,
          });
        }
    const origAbs: (x: number) => number = Math.abs;
    const origImul: (a: number, b: number) => number = Math.imul;
    let absCalls: number = 0;
    let imulCalls: number = 0;
    Math.abs = (x: number): number => {
      ++absCalls;
      return origAbs(x);
    };
    Math.imul = (a: number, b: number): number => {
      ++imulCalls;
      return origImul(a, b);
    };
    let mesh125: ReturnType<typeof tetrahedralizeDelaunay>;
    try {
      mesh125 = tetrahedralizeDelaunay(cloud125);
    } finally {
      Math.abs = origAbs;
      Math.imul = origImul;
    }
    assert.ok(mesh125.tetrahedra.length > 300);
    for (const t of mesh125.tetrahedra) {
      const a = mesh125.points[t[0]]!;
      const b = mesh125.points[t[1]]!;
      const c = mesh125.points[t[2]]!;
      const d = mesh125.points[t[3]]!;
      assert.ok(orient3d(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, d.x, d.y, d.z) < 0);
    }
    assert.ok(
      absCalls <= 85000 && imulCalls <= 20000,
      `125-point cloud took absCalls=${absCalls}, imulCalls=${imulCalls}`,
    );
  });
});
