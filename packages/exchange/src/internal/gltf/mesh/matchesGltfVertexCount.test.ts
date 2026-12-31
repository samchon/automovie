import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IExternalAsset } from "../../delivery/gltf/IExternalAsset";
import { readExternalPrimitive } from "../../delivery/gltf/readExternalPrimitive";

describe("matchesGltfVertexCount", (): void => {
  const positions: Uint8Array = new Uint8Array(
    Float32Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0).buffer,
  );

  /** Decode a three-vertex primitive whose other attributes state `count`. */
  function decode(count: number): ReturnType<typeof readExternalPrimitive> {
    const asset = {
      structure: {
        source: {
          accessors: [
            { bufferView: 0, componentType: 5126, count: 3, type: "VEC3" },
            // Without a buffer view, only the count bounds what is allocated.
            { componentType: 5126, count, type: "VEC3" },
            { componentType: 5126, count, type: "VEC2" },
            { componentType: 5126, count, type: "VEC3" },
          ],
          bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: positions.length }],
          payloads: [positions],
        },
      },
      materials: { materials: new Map(), bakedUvTransforms: new Map() },
      primitives: new Map(),
    } as unknown as IExternalAsset;
    return readExternalPrimitive(
      asset,
      {
        primitives: [
          { attributes: { POSITION: 0, NORMAL: 1, TEXCOORD_0: 2, COLOR_0: 3 } },
        ],
      },
      0,
      0,
    );
  }

  test("leaves out an attribute of another count before it is allocated", (): void => {
    const { geometry, findings } = decode(2 ** 40);
    assert.ok(geometry !== null && geometry.type === "mesh");
    assert.equal(geometry.mesh.positions.length, 9);
    assert.equal(geometry.mesh.normals, null);
    assert.equal(geometry.mesh.uvs, null);
    assert.equal(geometry.mesh.colors, undefined);
    assert.deepEqual(
      findings.map(({ path }): string => path),
      [
        "meshes[0].primitives[0].attributes.NORMAL",
        "meshes[0].primitives[0].attributes.TEXCOORD_0",
        "meshes[0].primitives[0].attributes.COLOR_0",
      ],
    );
    for (const { reason } of findings)
      assert.match(reason, /does not match the primitive's 3 vertices/u);
  });

  test("reads attributes that state one element for each vertex", (): void => {
    const { geometry, findings } = decode(3);
    assert.ok(geometry !== null && geometry.type === "mesh");
    assert.equal(geometry.mesh.normals?.length, 9);
    assert.equal(geometry.mesh.uvs?.length, 6);
    assert.equal(geometry.mesh.colors?.length, 9);
    assert.deepEqual(findings, []);
  });
});
