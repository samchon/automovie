import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { JOGGLE } from "./JOGGLE";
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
    const corners: IAutoMovieVector3[] = [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }];
    const mesh = tetrahedralizeDelaunay([...corners, { x: 0.25, y: 0.25, z: 0.25 }]);
    assert.equal(mesh.tetrahedra.length, 4);
    const total: number = mesh.tetrahedra.reduce((sum: number, t) => sum + Math.abs(volume6(mesh.points, t)) / 6, 0);
    assert.ok(Math.abs(total - 1 / 6) <= 1e-9);
  });

  test("tiles the unit cube's cospherical corners with positive tetrahedra", () => {
    const mesh = tetrahedralizeDelaunay(cube);
    const volumes = mesh.tetrahedra.map((t) => volume6(mesh.points, t) / 6);
    assert.ok(volumes.every((v: number) => v > 0));
    assert.ok(Math.abs(volumes.reduce((s: number, v: number) => s + v, 0) - 1) < 1e-9);
  });

  test("joggles each coordinate within JOGGLE epsilons of the largest", () => {
    const scaled = cube.map((p) => ({ x: 4 * p.x, y: 4 * p.y, z: -4 * p.z }));
    const bound = JOGGLE * Number.EPSILON * 4;
    tetrahedralizeDelaunay(scaled).points.forEach((p, i: number) => {
      assert.ok(Math.abs(p.x - scaled[i]!.x) <= bound);
      assert.ok(Math.abs(p.y - scaled[i]!.y) <= bound);
      assert.ok(Math.abs(p.z - scaled[i]!.z) <= bound);
    });
  });

  test("is deterministic", () => {
    assert.deepStrictEqual(tetrahedralizeDelaunay(cube), tetrahedralizeDelaunay(cube));
  });
});
