import { AutoMovieGeometryArrayArchiveOperations as Archive } from "@automovie/geometry";
import type { IAutoMovieMesh } from "@automovie/interface";
import { deflateSync, inflateSync } from "fflate/browser";
import assert from "node:assert/strict";
import { test } from "vitest";

import { registeredSkinMesh } from "../registeredSkinMesh";
import type { IHumanStoredMesh } from "./IHumanStoredMesh";
import { restoreHumanMesh } from "./restoreHumanMesh";
import { storeHumanMesh } from "./storeHumanMesh";

test("three vertices can address the far end of a compressed run without wrapping", () => {
  const mesh: IAutoMovieMesh = {
    positions: new Float32Array(9), indices: [0, 1, 2], normals: null, uvs: null, skin: null,
    physicalVertices: {
      sources: [{ domain: "point", id: 0, count: 4294967297 }],
      vertices: [0, 4294967295, 4294967296],
    },
  };
  const forms = new Map<ArrayBufferView, Archive.IForm>();
  const document = storeHumanMesh(mesh, forms);
  assert.deepEqual(document.physicalVertices!.vertices, Float64Array.of(0, 4294967295, 4294967296));
  const metadata = { producer: "physical rows" };
  const bytes = Archive.writeArrayArchive({
    document, forms, metadata, maximumBytes: 4096, deflate: (array) => deflateSync(array),
  });
  const stored = Archive.readArrayArchive({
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
