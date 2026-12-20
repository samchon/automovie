import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMesh, IAutoMovieVector3 } from "@automovie/interface";

import { buildConvexHull } from "./buildConvexHull";

// Signed volume; positive when every triangle winds counter-clockwise from outside.
function signedVolume(positions: readonly number[], indices: readonly number[]): number {
  const p = (i: number): number[] => positions.slice(3 * i, 3 * i + 3);
  let six: number = 0;
  for (let t: number = 0; t < indices.length; t += 3) {
    const [a, b, c] = [p(indices[t]!), p(indices[t + 1]!), p(indices[t + 2]!)];
    six += a[0]! * (b[1]! * c[2]! - b[2]! * c[1]!) - a[1]! * (b[0]! * c[2]! - b[2]! * c[0]!) + a[2]! * (b[0]! * c[1]! - b[1]! * c[0]!);
  }
  return six / 6;
}

describe("buildConvexHull", (): void => {
  test("stops before hull construction on a non-finite point", () => {
    let reads: number = 0;
    const vertex = {
      get x(): number {
        ++reads;
        return 1;
      },
      y: 0, z: 0,
    };
    const points = [vertex, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }];
    for (const z of [NaN, Infinity, -Infinity])
      assert.throws(() => buildConvexHull([{ x: 0, y: 0, z }, ...points]), /point\[0\].*finite/);
    assert.equal(reads, 0);
    const tetrahedron = buildConvexHull([{ x: 0, y: 0, z: 0 }, ...points]);
    assert.ok(reads > 0);
    assert.equal(tetrahedron.indices!.length, 12);
    assert.equal(signedVolume(tetrahedron.positions, tetrahedron.indices!), 1 / 6);
  });

  test("closes the hull of a cube's corners and an interior point outward", (): void => {
    const points: IAutoMovieVector3[] = [{ x: 0.5, y: 0.5, z: 0.5 }];
    for (let corner: number = 0; corner < 8; ++corner) points.push({ x: corner & 1, y: (corner >> 1) & 1, z: (corner >> 2) & 1 });
    const mesh: IAutoMovieMesh = buildConvexHull(points);
    assert.ok(Math.abs(signedVolume(mesh.positions, mesh.indices!) - 1) < 1e-12, `volume ${signedVolume(mesh.positions, mesh.indices!)}`);
    assert.ok(!mesh.positions.some((value: number): boolean => value === 0.5), "interior point dropped");
    // Watertight: faces may carry their own vertex copies, so weld corners by
    // position; then every undirected edge borders exactly two triangles, once
    // in each direction.
    const corner = (index: number): string => mesh.positions.slice(3 * index, 3 * index + 3).join(",");
    const directed: Map<string, number> = new Map();
    for (let t: number = 0; t < mesh.indices!.length; t += 3)
      for (let k: number = 0; k < 3; ++k) {
        const key: string = `${corner(mesh.indices![t + k]!)}>${corner(mesh.indices![t + ((k + 1) % 3)]!)}`;
        directed.set(key, (directed.get(key) ?? 0) + 1);
      }
    for (const [key, count] of directed) {
      const [from, to] = key.split(">");
      assert.equal(count, 1, `edge ${key} once`);
      assert.equal(directed.get(`${to}>${from}`), 1, `edge ${key} reversed once`);
    }
  });

  test("refuses points spanning no volume", (): void => {
    assert.throws(
      () => buildConvexHull([{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 1, y: 1, z: 0 }]),
      /^Error: A convex hull needs points spanning positive volume\.$/,
    );
  });
});
