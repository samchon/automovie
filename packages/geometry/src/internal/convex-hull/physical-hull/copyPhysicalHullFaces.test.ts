import assert from "node:assert/strict";
import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { PHYSICAL_HULL_COORDS } from "./PHYSICAL_HULL_COORDS";
import { buildPhysicalHullFaces } from "./buildPhysicalHullFaces";
import { copyPhysicalHullFaces } from "./copyPhysicalHullFaces";

describe("copyPhysicalHullFaces", (): void => {
  const tetrahedron: IAutoMovieVector3[] = [
    { x: 0, y: 0, z: 0 },
    { x: 1, y: 0, z: 0 },
    { x: 0, y: 1, z: 0 },
    { x: 0, y: 0, z: 1 },
    { x: 0.125, y: 0.125, z: 0.125 },
  ];

  test("copies oriented incidences and the burial of a discarded point", (): void => {
    const source: IAutoMoviePhysicalHullFaces.IHull = buildPhysicalHullFaces(tetrahedron);
    const copy: IAutoMoviePhysicalHullFaces.IHull = copyPhysicalHullFaces(source);
    for (const key of ["flat", "edges", PHYSICAL_HULL_COORDS])
      for (const hull of [source, copy])
        assert.equal(typeof Object.getOwnPropertyDescriptor(hull, key)?.get, "function");
    // The interior point is exactly 1/8 m under the three coordinate planes.
    assert.equal(copy.buried, 0.125);
    assert.equal(copy.vertices.length, 4);
    assert.equal(copy.faces.length, 4);
    assert.equal(copy.edges?.length, 6);
    for (const [i, face] of copy.faces.entries()) {
      const original: IAutoMoviePhysicalHullFaces.IFace = source.faces[i]!;
      assert.notEqual(face.normal, original.normal);
      assert.notEqual(face.loop, original.loop);
      for (const [j, point] of face.loop.entries()) {
        assert.notEqual(point, original.loop[j]);
        assert.equal(point, copy.vertices[source.vertices.indexOf(original.loop[j]!)]);
      }
      const a: IAutoMovieVector3 = face.loop[0]!;
      const b: IAutoMovieVector3 = face.loop[1]!;
      const c: IAutoMovieVector3 = face.loop[2]!;
      const x: number = (b.y - a.y) * (c.z - a.z) - (b.z - a.z) * (c.y - a.y);
      const y: number = (b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z);
      const z: number = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
      assert.ok(x * (a.x - 0.25) + y * (a.y - 0.25) + z * (a.z - 0.25) > 0);
    }
    assert.deepEqual(copy, source);
    assert.notEqual(Reflect.get(copy, PHYSICAL_HULL_COORDS), Reflect.get(source, PHYSICAL_HULL_COORDS));
    assert.notEqual(copy.flat, source.flat);
    assert.notEqual(copy.edges, source.edges);
    copy.vertices[0]!.x = 19;
    copy.centre.z = 23;
    assert.deepEqual(source, buildPhysicalHullFaces(tetrahedron));
    assert.equal(source.vertices[0]!.x, 0);
  });

  test("a frozen hull still has its tables, each computed once", (): void => {
    const open: IAutoMoviePhysicalHullFaces.IHull = buildPhysicalHullFaces(tetrahedron);
    const hull: IAutoMoviePhysicalHullFaces.IHull = Object.freeze(buildPhysicalHullFaces(tetrahedron));
    for (const key of ["flat", "edges", PHYSICAL_HULL_COORDS]) {
      assert.deepEqual(Reflect.get(hull, key), Reflect.get(open, key));
      assert.equal(Reflect.get(hull, key), Reflect.get(hull, key));
    }
  });

  test("ignores materialized tables and does not merge coincident vertices", (): void => {
    const point: IAutoMovieVector3 = { x: -0, y: 2, z: 3 };
    const source: IAutoMoviePhysicalHullFaces.IHull = {
      ...buildPhysicalHullFaces([]), vertices: [point, { ...point }, point], edges: [[point, point]],
    };
    const copy: IAutoMoviePhysicalHullFaces.IHull = copyPhysicalHullFaces(source);
    assert.notEqual(copy.vertices[0], point);
    assert.notEqual(copy.vertices[0], copy.vertices[1]);
    assert.equal(copy.vertices[0], copy.vertices[2]);
    assert.ok(Object.is(copy.vertices[0]!.x, -0));
    assert.deepEqual(copy.edges, []);
  });
});
