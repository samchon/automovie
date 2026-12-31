import { AutoMovieGeometryArrayArchiveOperations } from "@automovie/geometry";
import type { IAutoMovieMesh, IAutoMovieMeshMorphTarget } from "@automovie/interface";
import { deflateSync, inflateSync } from "fflate/browser";
import assert from "node:assert/strict";
import { test } from "vitest";

import { registeredSkinMesh } from "../registeredSkinMesh";
import type { IHumanStoredMesh } from "./IHumanStoredMesh";
import { restoreHumanMesh } from "./restoreHumanMesh";
import { storeHumanMesh } from "./storeHumanMesh";

test("stores short physical rows and target forms in one pass", (): void => {
  for (const n of [12, 24]) {
    let rows: number = 0;
    let targetReads: number = 0;
    const targets: IAutoMovieMeshMorphTarget[] = Array.from(
      { length: n }, (_, i) => ({
        name: String(i), indices: [i],
        positions: Float32Array.of(0.25, 0, 0),
        normals: Float32Array.of(0, 0, 0),
      }),
    );
    const vertices: (number | null)[] = Array.from(
      { length: n }, (_, i) => i % 3 === 0 ? null : i,
    );
    const mesh: IAutoMovieMesh = {
      positions: new Float32Array(3 * n), indices: null, normals: null, uvs: null, skin: null,
      get targets(): IAutoMovieMeshMorphTarget[] {
        ++targetReads;
        return targets;
      },
      physicalVertices: {
        sources: [{ domain: "point", id: 0, count: n }],
        vertices: new Proxy(vertices, {
          get(target, key) {
            if (typeof key === "string" && /^\d+$/u.test(key)) ++rows;
            return Reflect.get(target, key);
          },
        }),
      },
    };
    const forms = new Map<ArrayBufferView, AutoMovieGeometryArrayArchiveOperations.IForm>();
    const stored: IHumanStoredMesh = storeHumanMesh(mesh, forms);
    assert.deepEqual(restoreHumanMesh(stored).physicalVertices!.vertices, vertices);
    assert.deepEqual(stored.targets, targets);
    assert.equal(forms.size, 1 + 2 * n);
    assert.ok(new Set(forms.values()).size <= 3);
    assert.ok(rows <= n, `${rows} reads for ${n} physical rows`);
    assert.ok(targetReads <= 1, `${targetReads} reads of the target list`);
  }
});

test("three vertices can address the far end of a compressed run without wrapping", () => {
  const mesh: IAutoMovieMesh = {
    positions: new Float32Array(9), indices: [0, 1, 2], normals: null, uvs: null, skin: null,
    physicalVertices: {
      sources: [{ domain: "point", id: 0, count: 4294967297 }],
      vertices: [0, 4294967295, 4294967296],
    },
  };
  const forms = new Map<ArrayBufferView, AutoMovieGeometryArrayArchiveOperations.IForm>();
  const document = storeHumanMesh(mesh, forms);
  assert.deepEqual(document.physicalVertices!.vertices, Float64Array.of(0, 4294967295, 4294967296));
  const metadata = { producer: "physical rows" };
  const bytes = AutoMovieGeometryArrayArchiveOperations.writeArrayArchive({
    document, forms, metadata, maximumBytes: 4096, deflate: (array) => deflateSync(array),
  });
  const stored = AutoMovieGeometryArrayArchiveOperations.readArrayArchive({
    bytes, metadata, maximumArrayBytes: 4096, inflate: (array) => inflateSync(array),
  }).document as IHumanStoredMesh;
  const restored = restoreHumanMesh(stored);
  assert.deepEqual(restored.physicalVertices, mesh.physicalVertices);
  assert.deepEqual(registeredSkinMesh("body", restored, null).physicalVertices, [0, 1, 2]);
  mesh.physicalVertices!.vertices = [0, null, 2147483647];
  const short = storeHumanMesh(mesh, forms);
  assert.deepEqual(short.physicalVertices!.vertices, Int32Array.of(0, -1, 2147483647));
  assert.deepEqual(restoreHumanMesh(short).physicalVertices, mesh.physicalVertices);
  mesh.physicalVertices!.vertices = [2147483648, null, 0];
  assert.deepEqual(restoreHumanMesh(storeHumanMesh(mesh, forms)).physicalVertices, mesh.physicalVertices);
  mesh.physicalVertices!.vertices[0] = -1;
  assert.throws(() => storeHumanMesh(mesh, forms), /physical source/);
  short.physicalVertices!.vertices[0] = -2;
  assert.throws(() => restoreHumanMesh(short), /physical source/);
});
