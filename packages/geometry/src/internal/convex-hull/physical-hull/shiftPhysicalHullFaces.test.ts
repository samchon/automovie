import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { buildPhysicalHullFaces } from "./buildPhysicalHullFaces";
import { shiftPhysicalHullFaces } from "./shiftPhysicalHullFaces";
import { shiftPhysicalHullPoints } from "./shiftPhysicalHullPoints";

describe("shiftPhysicalHullFaces", () => {
  test("moving a sloping face back from a distant origin recovers its local plane", () => {
    const vertices = [
      { x: 0, y: 0, z: 0 }, { x: 3, y: 0, z: 0 },
      { x: 0, y: 4, z: 0 }, { x: 0, y: 0, z: 5 },
    ];
    const far = 2 ** 47;
    for (const tables of [false, true]) {
      const source = buildPhysicalHullFaces(vertices, tables);
      const away = shiftPhysicalHullFaces(source, { x: -far, y: far, z: -far });
      const back = shiftPhysicalHullFaces(away, { x: far, y: -far, z: far });
      assert.deepEqual(back.vertices, source.vertices);
      for (const hull of [away, back])
        for (const [i, { normal, loop, offset }] of hull.faces.entries()) {
          assert.equal(hull.flat!.planes[4 * i + 3], offset);
          for (const p of loop) {
            const dot = p.x * normal.x + p.y * normal.y + p.z * normal.z;
            // Two evaluations of a three-term dot product at this frame's scale.
            const size = Math.max(5, Math.abs(p.x), Math.abs(p.y), Math.abs(p.z));
            assert.ok(Math.abs(dot - offset) <= 12 * Number.EPSILON * size);
          }
        }
    }
  });

  test("matches a freshly built hull on shifted points without rerunning quickhull", () => {
    const points: IAutoMovieVector3[] = [
      { x: 1, y: 2, z: 3 },
      { x: 3, y: 2, z: 3 },
      { x: 1, y: 5, z: 3 },
      { x: 3, y: 5, z: 3 },
      { x: 1, y: 2, z: 7 },
      { x: 3, y: 2, z: 7 },
      { x: 1, y: 5, z: 7 },
      { x: 3, y: 5, z: 7 },
    ];
    const origin: IAutoMovieVector3 = { x: 2, y: 3.5, z: 5 };
    const source = buildPhysicalHullFaces(points, false);
    assert.equal(source.flat, undefined);
    assert.equal(source.edges, undefined);

    const shifted = shiftPhysicalHullFaces(source, origin);
    const rebuilt = buildPhysicalHullFaces(shiftPhysicalHullPoints(points, origin));
    assert.equal(shifted.faces.length, rebuilt.faces.length);
    assert.equal(shifted.vertices.length, rebuilt.vertices.length);
    assert.ok(shifted.flat !== undefined);
    assert.ok(shifted.edges !== undefined);
    assert.ok(Math.abs(shifted.centre.x - rebuilt.centre.x) < 1e-12);
    assert.ok(Math.abs(shifted.centre.y - rebuilt.centre.y) < 1e-12);
    assert.ok(Math.abs(shifted.centre.z - rebuilt.centre.z) < 1e-12);
    assert.ok(Math.abs(shifted.radius - rebuilt.radius) < 1e-12);
    assert.ok(Math.abs(shifted.depth - rebuilt.depth) < 1e-12);
    for (let i: number = 0; i < shifted.faces.length; ++i) {
      assert.ok(Math.abs(shifted.faces[i]!.offset - rebuilt.faces[i]!.offset) < 1e-12);
      assert.deepEqual(shifted.faces[i]!.normal, rebuilt.faces[i]!.normal);
      assert.deepEqual(shifted.faces[i]!.loop, rebuilt.faces[i]!.loop);
    }

    // Also verify direct flat/edge shifting when the source hull already carries tables.
    const sourceWithTables = buildPhysicalHullFaces(points, true);
    const shiftedTables = shiftPhysicalHullFaces(sourceWithTables, origin);
    assert.deepEqual(shiftedTables.flat!.starts, rebuilt.flat!.starts);
    assert.equal(shiftedTables.flat!.planes.length, rebuilt.flat!.planes.length);
    for (let i: number = 0; i < shiftedTables.flat!.planes.length; ++i)
      assert.ok(Math.abs(shiftedTables.flat!.planes[i]! - rebuilt.flat!.planes[i]!) < 1e-12);
    assert.equal(shiftedTables.flat!.edges.length, rebuilt.flat!.edges.length);
    for (let i: number = 0; i < shiftedTables.flat!.edges.length; ++i)
      assert.ok(Math.abs(shiftedTables.flat!.edges[i]! - rebuilt.flat!.edges[i]!) < 1e-12);
    assert.deepEqual(shiftedTables.edges, rebuilt.edges);
  });
});
