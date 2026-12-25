import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePhysicalHullFaces } from "@automovie/interface";

import { buildPhysicalHullFaces } from "./buildPhysicalHullFaces";

describe("buildPhysicalHullFaces", () => {
  const cube = [0, 1].flatMap((x: number) =>
    [0, 1].flatMap((y: number) => [0, 1].map((z: number) => ({ x, y, z }))),
  );
  const inside = { x: 0.5, y: 0.5, z: 0.25 };
  const counterClockwise = (face: IAutoMoviePhysicalHullFaces.IFace): boolean => {
    const [a, b, c] = face.loop;
    const u = { x: b!.x - a!.x, y: b!.y - a!.y, z: b!.z - a!.z };
    const v = { x: c!.x - b!.x, y: c!.y - b!.y, z: c!.z - b!.z };
    const n = {
      x: u.y * v.z - u.z * v.y,
      y: u.z * v.x - u.x * v.z,
      z: u.x * v.y - u.y * v.x,
    };
    return n.x * face.normal.x + n.y * face.normal.y + n.z * face.normal.z > 0;
  };

  test("finds a cube's six square faces, counter clockwise from outside", () => {
    const hull = buildPhysicalHullFaces([...cube, inside]);
    assert.equal(hull.faces.length, 6);
    for (const face of hull.faces) {
      assert.equal(face.loop.length, 4);
      assert.ok(counterClockwise(face));
      // Each face plane is an axis plane at 0 or 1.
      const along = Math.abs(face.normal.x) + Math.abs(face.normal.y) + Math.abs(face.normal.z);
      assert.ok(Math.abs(along - 1) < 1e-12);
      for (const vertex of face.loop)
        assert.ok(
          Math.abs(
            face.normal.x * vertex.x + face.normal.y * vertex.y + face.normal.z * vertex.z - face.offset,
          ) < 1e-12,
        );
    }
    assert.equal(hull.edges?.length, 12);
  });

  test("summarizes the vertices, sphere and burial depth", () => {
    const hull = buildPhysicalHullFaces([...cube, inside]);
    // The interior point is no vertex; it lies 1/4 under the face z = 0.
    assert.equal(hull.vertices.length, 8);
    assert.ok(!hull.vertices.includes(inside));
    assert.deepEqual(hull.centre, { x: 0.5, y: 0.5, z: 0.5 });
    assert.ok(Math.abs(hull.radius - Math.sqrt(3) / 2) < 1e-12);
    assert.ok(Math.abs(hull.depth - 0.5) < 1e-12);
    assert.ok(Math.abs(hull.buried - 0.25) < 1e-12);
    // The tolerance is the weld distance of coordinates up to 1.
    assert.equal(hull.tolerance, 1e-12);
  });

  test("merges a flat ring of coplanar points into one face", () => {
    // An octagonal prism: two eight-point faces and eight sides.
    const ring = Array.from({ length: 8 }, (_: unknown, k: number) => ({
      x: Math.cos((k * Math.PI) / 4),
      y: Math.sin((k * Math.PI) / 4),
    }));
    const hull = buildPhysicalHullFaces([
      ...ring.map(({ x, y }) => ({ x, y, z: 0 })),
      ...ring.map(({ x, y }) => ({ x, y, z: 1 })),
    ]);
    assert.equal(hull.faces.length, 10);
    assert.equal(hull.faces.filter((face) => face.loop.length === 8).length, 2);
  });

  test("preserves exact diameter cutoff for small inner face in ambiguous AABB band", () => {
    const s: number = 9.5e-7;
    const points = [
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 0, z: 1 },
      { x: s, y: 0, z: 0 },
      { x: 0, y: s, z: 0 },
      { x: 0, y: 0, z: s },
    ];
    const hull = buildPhysicalHullFaces(points);
    // Exact diameter is sqrt(2) (not AABB diagonal sqrt(3)), so the small inner
    // triangle (doubled area sqrt(3) * s^2 ≈ 1.563e-12 > 1e-12 * sqrt(2)) stays closed.
    assert.equal(hull.vertices.length, 6);
    assert.equal(hull.faces.length, 5);
    assert.equal(hull.edges?.length, 9);
  });
});
