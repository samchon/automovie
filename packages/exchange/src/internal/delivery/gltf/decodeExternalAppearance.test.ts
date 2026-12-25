import { AutoMovieGeometryMatrix4 } from "@automovie/geometry";
import type {
  IAutoMovieExportError,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelPart,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createExportModel } from "../../test/export/createExportModel";
import { decodeExternalAppearance } from "./decodeExternalAppearance";

function toGltfBytes(
  document: Record<string, unknown>,
): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(Buffer.from(JSON.stringify(document), "utf8"));
}

function packBuffer(
  chunks: readonly ArrayBufferView[],
): { readonly uri: string; readonly byteLength: number; readonly offsets: readonly number[] } {
  const offsets: number[] = [];
  let total: number = 0;
  for (const chunk of chunks) {
    total = Math.ceil(total / 4) * 4;
    offsets.push(total);
    total += chunk.byteLength;
  }
  const bytes: Uint8Array = new Uint8Array(total);
  for (let i: number = 0; i < chunks.length; ++i) {
    const chunk: ArrayBufferView = chunks[i]!;
    bytes.set(
      new Uint8Array(chunk.buffer, chunk.byteOffset, chunk.byteLength),
      offsets[i]!,
    );
  }
  return {
    uri: `data:application/octet-stream;base64,${Buffer.from(bytes).toString("base64")}`,
    byteLength: bytes.byteLength,
    offsets,
  };
}

function normalize3(
  x: number,
  y: number,
  z: number,
): readonly [number, number, number] {
  const len: number = Math.hypot(x, y, z);
  return len > 0 ? [x / len, y / len, z / len] : [0, 0, 0];
}

function assertVec3Close(
  actual: readonly [number, number, number],
  expected: readonly [number, number, number],
  tolerance: number,
): void {
  for (let i: number = 0; i < 3; ++i)
    assert.ok(
      Math.abs(actual[i]! - expected[i]!) <= tolerance,
      `component ${i}: got ${actual[i]}, expected ${expected[i]}`,
    );
}

describe("decodeExternalAppearance", (): void => {
  test("transforms morph position and normal deltas when baking a sheared rigid transform", (): void => {
    const positions: Float32Array = new Float32Array([
      0, 0, 0,
      1, 0, 0,
      0, 1, 0,
    ]);
    const normals: Float32Array = new Float32Array([
      1, 0, 0,
      1, 0, 0,
      1, 0, 0,
    ]);
    const morphPositions: Float32Array = new Float32Array([
      1, 0, 0,
      0, 1, 0,
      0, 0, 1,
    ]);
    const morphNormals: Float32Array = new Float32Array([
      -1, 1, 0,
      -1, 1, 0,
      -1, 1, 0,
    ]);
    const packed = packBuffer([
      positions,
      normals,
      morphPositions,
      morphNormals,
    ]);
    const angle: number = Math.PI / 4;
    const halfSin: number = Math.sin(angle / 2);
    const halfCos: number = Math.cos(angle / 2);
    const gltf: Record<string, unknown> = {
      asset: { version: "2.0" },
      scene: 0,
      scenes: [{ nodes: [0] }],
      nodes: [
        { name: "scaled_parent", scale: [2, 1, 1], children: [1] },
        {
          name: "sheared_mesh",
          translation: [1, 2, 3],
          rotation: [0, 0, halfSin, halfCos],
          mesh: 0,
        },
      ],
      meshes: [
        {
          name: "panel",
          extras: { targetNames: ["stretch"] },
          primitives: [
            {
              attributes: { POSITION: 0, NORMAL: 1 },
              targets: [{ POSITION: 2, NORMAL: 3 }],
            },
          ],
        },
      ],
      buffers: [{ uri: packed.uri, byteLength: packed.byteLength }],
      bufferViews: [
        { buffer: 0, byteOffset: packed.offsets[0], byteLength: positions.byteLength },
        { buffer: 0, byteOffset: packed.offsets[1], byteLength: normals.byteLength },
        { buffer: 0, byteOffset: packed.offsets[2], byteLength: morphPositions.byteLength },
        { buffer: 0, byteOffset: packed.offsets[3], byteLength: morphNormals.byteLength },
      ],
      accessors: [
        { bufferView: 0, componentType: 5126, count: 3, type: "VEC3", min: [0, 0, 0], max: [1, 1, 0] },
        { bufferView: 1, componentType: 5126, count: 3, type: "VEC3" },
        { bufferView: 2, componentType: 5126, count: 3, type: "VEC3" },
        { bufferView: 3, componentType: 5126, count: 3, type: "VEC3" },
      ],
    };

    const model: IAutoMovieModel = createExportModel();
    const errors: IAutoMovieExportError[] = [];
    const decoded = decodeExternalAppearance(
      model,
      "sheared.gltf",
      toGltfBytes(gltf),
      (): null => null,
      errors,
      "models[0]",
    );
    assert.ok(decoded !== null && decoded.selectedParts !== undefined);
    assert.equal(decoded.selectedParts.length, 1);
    const part: IAutoMovieModelPart = decoded.selectedParts[0]!;
    assert.equal(part.transform, null);
    assert.equal(part.geometry.type, "mesh");
    const mesh: IAutoMovieMesh = part.geometry.mesh;
    assert.ok(mesh.normals !== null);
    assert.ok(mesh.targets !== undefined && mesh.targets.length === 1);
    const target = mesh.targets[0]!;
    assert.equal(target.name, "stretch");
    assert.ok(target.normals !== null);

    // World linear matrix L = diag(2, 1, 1) * RotZ(45 deg):
    // col 0 = (sqrt(2), sqrt(1/2), 0), col 1 = (-sqrt(2), sqrt(1/2), 0), col 2 = (0, 0, 1).
    const s: number = Math.SQRT1_2;
    // Morph position deltas transform by L without translation.
    assertVec3Close(
      [target.positions[0]!, target.positions[1]!, target.positions[2]!],
      [2 * s, s, 0],
      1e-5,
    );
    assertVec3Close(
      [target.positions[3]!, target.positions[4]!, target.positions[5]!],
      [-2 * s, s, 0],
      1e-5,
    );
    assertVec3Close(
      [target.positions[6]!, target.positions[7]!, target.positions[8]!],
      [0, 0, 1],
      1e-5,
    );

    // L^-T = diag(0.5, 1, 1) * RotZ(45 deg):
    // maps (nx, ny, nz) -> (0.5 * s * (nx - ny), s * (nx + ny), nz).
    for (const weight of [0, 0.5, 1]) {
      const srcX: number = 1 - weight;
      const srcY: number = weight;
      const expected = normalize3(
        0.5 * s * (srcX - srcY),
        s * (srcX + srcY),
        0,
      );
      const actual = normalize3(
        mesh.normals[0]! + weight * target.normals[0]!,
        mesh.normals[1]! + weight * target.normals[1]!,
        mesh.normals[2]! + weight * target.normals[2]!,
      );
      assertVec3Close(actual, expected, 1e-5);
    }
  });

  test("transforms skinned morph deltas and rigid carrier local offset into the target rig frame", (): void => {
    const positions: Float32Array = new Float32Array([
      1, 0, 0,
      0, 1, 0,
      0, 0, 1,
    ]);
    const normals: Float32Array = new Float32Array([
      1, 0, 0,
      1, 0, 0,
      1, 0, 0,
    ]);
    const morphPositions: Float32Array = new Float32Array([
      0.5, 0.25, -0.5,
      0, 0, 0,
      0, 0, 0,
    ]);
    const morphNormals: Float32Array = new Float32Array([
      -1, 1, 0,
      -1, 1, 0,
      -1, 1, 0,
    ]);
    const joints: Uint16Array = new Uint16Array([
      0, 0, 0, 0,
      0, 0, 0, 0,
      0, 0, 0, 0,
    ]);
    const weights: Float32Array = new Float32Array([
      1, 0, 0, 0,
      1, 0, 0, 0,
      1, 0, 0, 0,
    ]);
    // Explicit IBM = diag(2, 1, 3, 1); joint node sits at T(1, 2, 3) * RotY(90 deg).
    const ibms: Float32Array = new Float32Array([
      2, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, 3, 0,
      0, 0, 0, 1,
    ]);
    const packed = packBuffer([
      positions,
      normals,
      morphPositions,
      morphNormals,
      joints,
      weights,
      ibms,
    ]);
    const gltf: Record<string, unknown> = {
      asset: { version: "2.0" },
      scene: 0,
      scenes: [{ nodes: [0, 1] }],
      nodes: [
        {
          name: "root_joint",
          translation: [1, 2, 3],
          rotation: [0, Math.SQRT1_2, 0, Math.SQRT1_2],
          children: [2],
        },
        { name: "skinned_mesh", mesh: 0, skin: 0 },
        { name: "attached_prop", translation: [0, 0.5, 0], mesh: 1 },
      ],
      skins: [{ joints: [0], inverseBindMatrices: 6 }],
      meshes: [
        {
          name: "body",
          extras: { targetNames: ["smile"] },
          primitives: [
            {
              attributes: {
                POSITION: 0,
                NORMAL: 1,
                JOINTS_0: 4,
                WEIGHTS_0: 5,
              },
              targets: [{ POSITION: 2, NORMAL: 3 }],
            },
          ],
        },
        {
          name: "prop",
          primitives: [{ attributes: { POSITION: 0 } }],
        },
      ],
      buffers: [{ uri: packed.uri, byteLength: packed.byteLength }],
      bufferViews: [
        { buffer: 0, byteOffset: packed.offsets[0], byteLength: positions.byteLength },
        { buffer: 0, byteOffset: packed.offsets[1], byteLength: normals.byteLength },
        { buffer: 0, byteOffset: packed.offsets[2], byteLength: morphPositions.byteLength },
        { buffer: 0, byteOffset: packed.offsets[3], byteLength: morphNormals.byteLength },
        { buffer: 0, byteOffset: packed.offsets[4], byteLength: joints.byteLength },
        { buffer: 0, byteOffset: packed.offsets[5], byteLength: weights.byteLength },
        { buffer: 0, byteOffset: packed.offsets[6], byteLength: ibms.byteLength },
      ],
      accessors: [
        { bufferView: 0, componentType: 5126, count: 3, type: "VEC3", min: [0, 0, 0], max: [1, 1, 1] },
        { bufferView: 1, componentType: 5126, count: 3, type: "VEC3" },
        { bufferView: 2, componentType: 5126, count: 3, type: "VEC3" },
        { bufferView: 3, componentType: 5126, count: 3, type: "VEC3" },
        { bufferView: 4, componentType: 5123, count: 3, type: "VEC4" },
        { bufferView: 5, componentType: 5126, count: 3, type: "VEC4" },
        { bufferView: 6, componentType: 5126, count: 1, type: "MAT4" },
      ],
    };

    const model: IAutoMovieModel = createExportModel();
    const errors: IAutoMovieExportError[] = [];
    const decoded = decodeExternalAppearance(
      model,
      "skinned.gltf",
      toGltfBytes(gltf),
      (): null => null,
      errors,
      "models[0]",
    );
    assert.ok(decoded !== null && decoded.selectedParts !== undefined);
    assert.equal(decoded.selectedParts.length, 2);

    const skinnedPart: IAutoMovieModelPart | undefined =
      decoded.selectedParts.find(
        (part): boolean =>
          part.geometry.type === "mesh" && part.geometry.mesh.skin !== null,
      );
    assert.ok(skinnedPart !== undefined && skinnedPart.geometry.type === "mesh");
    const skinnedMesh: IAutoMovieMesh = skinnedPart.geometry.mesh;
    assert.ok(skinnedMesh.normals !== null);
    assert.ok(skinnedMesh.targets !== undefined && skinnedMesh.targets.length === 1);
    const target = skinnedMesh.targets[0]!;
    assert.ok(target.normals !== null);

    // M_0 = T(1,2,3) * RotY(90) * diag(2,1,3):
    // p' = (3z + 1, y + 2, -2x + 3), L * dp = (3 dz, dy, -2 dx).
    assertVec3Close(
      [skinnedMesh.positions[0]!, skinnedMesh.positions[1]!, skinnedMesh.positions[2]!],
      [1, 2, 1],
      1e-5,
    );
    assertVec3Close(
      [target.positions[0]!, target.positions[1]!, target.positions[2]!],
      [-1.5, 0.25, -1],
      1e-5,
    );
    // L^-T maps (nx, ny, nz) -> (nz / 3, ny, -nx / 2).
    for (const weight of [0, 0.5, 1]) {
      const expected = normalize3(0, weight, -(1 - weight) / 2);
      const actual = normalize3(
        skinnedMesh.normals[0]! + weight * target.normals[0]!,
        skinnedMesh.normals[1]! + weight * target.normals[1]!,
        skinnedMesh.normals[2]! + weight * target.normals[2]!,
      );
      assertVec3Close(actual, expected, 1e-5);
    }

    // Rigid child of translated/rotated carrier joint recovers exact local offset via invertMatrix4.
    const rigidPart: IAutoMovieModelPart | undefined =
      decoded.selectedParts.find(
        (part): boolean => part.attachedBone === "root_joint",
      );
    assert.ok(rigidPart !== undefined && rigidPart.transform !== null);
    assertVec3Close(
      [
        rigidPart.transform.translation.x,
        rigidPart.transform.translation.y,
        rigidPart.transform.translation.z,
      ],
      [0, 0.5, 0],
      1e-5,
    );
  });

  test("preserves armature scale on externalRig rest positions and defaults omitted inverseBindMatrices to identity", (): void => {
    const positions: Float32Array = new Float32Array([
      100, 0, 0,
      0, 100, 0,
      0, 0, 100,
    ]);
    const joints: Uint16Array = new Uint16Array([
      0, 0, 0, 0,
      0, 0, 0, 0,
      0, 0, 0, 0,
    ]);
    const weights: Float32Array = new Float32Array([
      1, 0, 0, 0,
      1, 0, 0, 0,
      1, 0, 0, 0,
    ]);
    const packed = packBuffer([positions, joints, weights]);
    // Centimetre armature root (scale 0.01) above a joint at local (0, 100, 0) -> world (0, 1, 0).
    // Omitted inverseBindMatrices must default to identity per glTF 2.0 §3.7.3.1,
    // so M_0 = jointWorld * I maps (100, 0, 0) -> (1, 1, 0).
    const gltf: Record<string, unknown> = {
      asset: { version: "2.0" },
      scene: 0,
      scenes: [{ nodes: [0, 2] }],
      nodes: [
        { name: "armature", scale: [0.01, 0.01, 0.01], children: [1] },
        { name: "hips", translation: [0, 100, 0] },
        { name: "body", mesh: 0, skin: 0 },
      ],
      skins: [{ joints: [1] }],
      meshes: [
        {
          name: "body",
          primitives: [
            { attributes: { POSITION: 0, JOINTS_0: 1, WEIGHTS_0: 2 } },
          ],
        },
      ],
      buffers: [{ uri: packed.uri, byteLength: packed.byteLength }],
      bufferViews: [
        { buffer: 0, byteOffset: packed.offsets[0], byteLength: positions.byteLength },
        { buffer: 0, byteOffset: packed.offsets[1], byteLength: joints.byteLength },
        { buffer: 0, byteOffset: packed.offsets[2], byteLength: weights.byteLength },
      ],
      accessors: [
        { bufferView: 0, componentType: 5126, count: 3, type: "VEC3", min: [0, 0, 0], max: [100, 100, 100] },
        { bufferView: 1, componentType: 5123, count: 3, type: "VEC4" },
        { bufferView: 2, componentType: 5126, count: 3, type: "VEC4" },
      ],
    };

    const model: IAutoMovieModel = createExportModel();
    const errors: IAutoMovieExportError[] = [];
    const decoded = decodeExternalAppearance(
      model,
      "scaled-armature.gltf",
      toGltfBytes(gltf),
      (): null => null,
      errors,
      "models[0]",
    );
    assert.ok(decoded !== null && decoded.selectedParts !== undefined);
    assert.equal(decoded.selectedParts.length, 1);
    const part: IAutoMovieModelPart = decoded.selectedParts[0]!;
    assert.equal(part.geometry.type, "mesh");
    assertVec3Close(
      [
        part.geometry.mesh.positions[0]!,
        part.geometry.mesh.positions[1]!,
        part.geometry.mesh.positions[2]!,
      ],
      [1, 1, 0],
      1e-5,
    );
  });

  test("reverses triangle winding when baking a negative-determinant matrix on indexed and unindexed meshes", (): void => {
    const positions: Float32Array = new Float32Array([
      0, 0, 0,
      1, 0, 0,
      0, 1, 0,
    ]);
    const indices: Uint16Array = new Uint16Array([0, 1, 2]);
    const packed = packBuffer([positions, indices]);
    // Negative determinant with non-orthogonal shear forces bakeMatrix.
    const mirroredSheared: readonly number[] = [
      -1, 0, 0, 0,
      0.5, 1, 0, 0,
      0, 0, 1, 0,
      0, 0, 0, 1,
    ];
    const gltf: Record<string, unknown> = {
      asset: { version: "2.0" },
      scene: 0,
      scenes: [{ nodes: [0, 1] }],
      nodes: [
        { name: "indexed_mirror", matrix: mirroredSheared, mesh: 0 },
        { name: "unindexed_mirror", matrix: mirroredSheared, mesh: 1 },
      ],
      meshes: [
        {
          name: "tri_indexed",
          primitives: [{ attributes: { POSITION: 0 }, indices: 1 }],
        },
        {
          name: "tri_unindexed",
          primitives: [{ attributes: { POSITION: 0 } }],
        },
      ],
      buffers: [{ uri: packed.uri, byteLength: packed.byteLength }],
      bufferViews: [
        { buffer: 0, byteOffset: packed.offsets[0], byteLength: positions.byteLength },
        { buffer: 0, byteOffset: packed.offsets[1], byteLength: indices.byteLength },
      ],
      accessors: [
        { bufferView: 0, componentType: 5126, count: 3, type: "VEC3", min: [0, 0, 0], max: [1, 1, 0] },
        { bufferView: 1, componentType: 5123, count: 3, type: "SCALAR" },
      ],
    };

    const model: IAutoMovieModel = createExportModel();
    const errors: IAutoMovieExportError[] = [];
    const decoded = decodeExternalAppearance(
      model,
      "mirrored.gltf",
      toGltfBytes(gltf),
      (): null => null,
      errors,
      "models[0]",
    );
    assert.ok(decoded !== null && decoded.selectedParts !== undefined);
    assert.equal(decoded.selectedParts.length, 2);
    for (const part of decoded.selectedParts) {
      assert.equal(part.geometry.type, "mesh");
      assert.deepEqual(Array.from(part.geometry.mesh.indices ?? []), [0, 2, 1]);
    }
  });

  test("records a finding and skips a malformed accessor without aborting sibling primitives", (): void => {
    const positions: Float32Array = new Float32Array([
      0, 0, 0,
      1, 0, 0,
      0, 1, 0,
    ]);
    const packed = packBuffer([positions]);
    const gltf: Record<string, unknown> = {
      asset: { version: "2.0" },
      scene: 0,
      scenes: [{ nodes: [0] }],
      nodes: [{ name: "mixed", mesh: 0 }],
      meshes: [
        {
          name: "mixed",
          primitives: [
            { attributes: { POSITION: 99 } },
            { attributes: { POSITION: 0 } },
          ],
        },
      ],
      buffers: [{ uri: packed.uri, byteLength: packed.byteLength }],
      bufferViews: [
        { buffer: 0, byteOffset: packed.offsets[0], byteLength: positions.byteLength },
      ],
      accessors: [
        { bufferView: 0, componentType: 5126, count: 3, type: "VEC3", min: [0, 0, 0], max: [1, 1, 0] },
      ],
    };

    const model: IAutoMovieModel = createExportModel();
    const errors: IAutoMovieExportError[] = [];
    const decoded = decodeExternalAppearance(
      model,
      "malformed-accessor.gltf",
      toGltfBytes(gltf),
      (): null => null,
      errors,
      "models[0]",
    );
    assert.ok(decoded !== null && decoded.selectedParts !== undefined);
    assert.equal(decoded.selectedParts.length, 1);
    assert.ok(errors.some((error): boolean => error.kind === "binding"));
  });

  test("defaults omitted emissiveFactor to zero, compacts sparse TEXCOORD_n, and bakes sheared KHR_texture_transform", (): void => {
    const positions: Float32Array = new Float32Array([
      0, 0, 0,
      1, 0, 0,
      0, 1, 0,
    ]);
    const uvs: Float32Array = new Float32Array([
      1, 0,
      0, 1,
      1, 1,
    ]);
    const pngBytes: Uint8Array = Uint8Array.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ]);
    const packed = packBuffer([positions, uvs, pngBytes]);
    const gltf: Record<string, unknown> = {
      asset: { version: "2.0" },
      scene: 0,
      scenes: [{ nodes: [0] }],
      nodes: [{ name: "textured", mesh: 0 }],
      meshes: [
        {
          name: "textured",
          primitives: [
            {
              attributes: { POSITION: 0, TEXCOORD_2: 1 },
              material: 0,
            },
          ],
        },
      ],
      images: [{ bufferView: 2, mimeType: "image/png" }],
      textures: [{ source: 0 }],
      materials: [
        {
          name: "matte",
          pbrMetallicRoughness: {
            baseColorTexture: {
              index: 0,
              texCoord: 2,
              extensions: {
                KHR_texture_transform: {
                  offset: [0.25, 0.5],
                  rotation: Math.PI / 2,
                  scale: [2, 3],
                },
              },
            },
          },
          normalTexture: { index: 0, texCoord: 2 },
          // emissiveFactor omitted -> must default to [0, 0, 0] even with emissiveTexture present.
          emissiveTexture: { index: 0, texCoord: 2 },
        },
      ],
      buffers: [{ uri: packed.uri, byteLength: packed.byteLength }],
      bufferViews: [
        { buffer: 0, byteOffset: packed.offsets[0], byteLength: positions.byteLength },
        { buffer: 0, byteOffset: packed.offsets[1], byteLength: uvs.byteLength },
        { buffer: 0, byteOffset: packed.offsets[2], byteLength: pngBytes.byteLength },
      ],
      accessors: [
        { bufferView: 0, componentType: 5126, count: 3, type: "VEC3", min: [0, 0, 0], max: [1, 1, 0] },
        { bufferView: 1, componentType: 5126, count: 3, type: "VEC2" },
      ],
    };

    const model: IAutoMovieModel = createExportModel();
    const errors: IAutoMovieExportError[] = [];
    const decoded = decodeExternalAppearance(
      model,
      "material-uvs.gltf",
      toGltfBytes(gltf),
      (): null => null,
      errors,
      "models[0]",
    );
    assert.ok(decoded !== null && decoded.selectedParts !== undefined);
    assert.equal(decoded.selectedParts.length, 1);
    const part: IAutoMovieModelPart = decoded.selectedParts[0]!;
    assert.equal(part.geometry.type, "mesh");
    assert.ok(part.material !== null);
    const material = decoded.materials?.get(part.material);
    assert.ok(material !== undefined);

    // Omitted emissiveFactor leaves emissive null and drops emissiveTexture.
    assert.equal(material.emissive, null);
    assert.equal(material.emissiveTexture, undefined);

    // Sparse TEXCOORD_2 compacts to slot 0 for normalTexture.
    assert.ok(
      material.normalTexture !== null &&
        material.normalTexture !== undefined &&
        typeof material.normalTexture !== "string",
    );
    assert.equal(material.normalTexture.texCoord, 0);

    // Non-uniform scale + rotation on baseColorTexture is baked into a new UV set (slot 1).
    assert.ok(
      material.baseColorTexture !== null &&
        material.baseColorTexture !== undefined &&
        typeof material.baseColorTexture !== "string",
    );
    assert.equal(material.baseColorTexture.transform, undefined);
    assert.equal(material.baseColorTexture.texCoord, 1);
    const bakedUvs: readonly number[] | Float32Array | undefined =
      part.geometry.mesh.moreUvs?.[0];
    assert.ok(bakedUvs !== undefined);
    // At rotation = pi/2: u' = 3*v + 0.25, v' = -2*u + 0.5.
    // (1, 0) -> (0.25, -1.5); (0, 1) -> (3.25, 0.5); (1, 1) -> (3.25, -1.5).
    const expectedUvs: readonly number[] = [0.25, -1.5, 3.25, 0.5, 3.25, -1.5];
    for (let i: number = 0; i < expectedUvs.length; ++i)
      assert.ok(Math.abs(bakedUvs[i]! - expectedUvs[i]!) <= 1e-5);
  });

  test("resolves skeleton joints outside active scene roots without emitting off-scene meshes", (): void => {
    const positions: Float32Array = new Float32Array([
      0, 0, 0,
      1, 0, 0,
      0, 1, 0,
    ]);
    const joints: Uint16Array = new Uint16Array([
      0, 0, 0, 0,
      0, 0, 0, 0,
      0, 0, 0, 0,
    ]);
    const weights: Float32Array = new Float32Array([
      1, 0, 0, 0,
      1, 0, 0, 0,
      1, 0, 0, 0,
    ]);
    const packed = packBuffer([positions, joints, weights]);
    // Active scene 0 only lists node 1 (the skinned mesh). Node 0 is an off-scene
    // joint root, and node 2 is an off-scene mesh that must NOT be emitted.
    const gltf: Record<string, unknown> = {
      asset: { version: "2.0" },
      scene: 0,
      scenes: [{ nodes: [1] }],
      nodes: [
        { name: "offscene_joint", translation: [2, 3, 4] },
        { name: "active_skinned", mesh: 0, skin: 0 },
        { name: "offscene_mesh", mesh: 1 },
      ],
      skins: [{ joints: [0] }],
      meshes: [
        {
          name: "skinned",
          primitives: [
            { attributes: { POSITION: 0, JOINTS_0: 1, WEIGHTS_0: 2 } },
          ],
        },
        {
          name: "hidden",
          primitives: [{ attributes: { POSITION: 0 } }],
        },
      ],
      buffers: [{ uri: packed.uri, byteLength: packed.byteLength }],
      bufferViews: [
        { buffer: 0, byteOffset: packed.offsets[0], byteLength: positions.byteLength },
        { buffer: 0, byteOffset: packed.offsets[1], byteLength: joints.byteLength },
        { buffer: 0, byteOffset: packed.offsets[2], byteLength: weights.byteLength },
      ],
      accessors: [
        { bufferView: 0, componentType: 5126, count: 3, type: "VEC3", min: [0, 0, 0], max: [1, 1, 0] },
        { bufferView: 1, componentType: 5123, count: 3, type: "VEC4" },
        { bufferView: 2, componentType: 5126, count: 3, type: "VEC4" },
      ],
    };

    const model: IAutoMovieModel = createExportModel();
    const errors: IAutoMovieExportError[] = [];
    const decoded = decodeExternalAppearance(
      model,
      "offscene-joint.gltf",
      toGltfBytes(gltf),
      (): null => null,
      errors,
      "models[0]",
    );
    assert.ok(decoded !== null && decoded.selectedParts !== undefined);
    assert.equal(decoded.selectedParts.length, 1);
    const part: IAutoMovieModelPart = decoded.selectedParts[0]!;
    assert.equal(part.name, "active_skinned");
    assert.equal(part.geometry.type, "mesh");
    assertVec3Close(
      [
        part.geometry.mesh.positions[0]!,
        part.geometry.mesh.positions[1]!,
        part.geometry.mesh.positions[2]!,
      ],
      [2, 3, 4],
      1e-5,
    );
  });

  test("records findings and keeps geometry when an image data URI or skin attribute set is malformed", (): void => {
    const positions: Float32Array = new Float32Array([
      0, 0, 0,
      1, 0, 0,
      0, 1, 0,
    ]);
    const weights: Float32Array = new Float32Array([
      1, 0, 0, 0,
      1, 0, 0, 0,
      1, 0, 0, 0,
    ]);
    const packed = packBuffer([positions, weights]);
    // Image 0 has a malformed data URI without a comma; primitive 0 has JOINTS_0
    // referencing a float VEC3 accessor (invalid for admitSkinSets).
    const gltf: Record<string, unknown> = {
      asset: { version: "2.0" },
      scene: 0,
      scenes: [{ nodes: [0, 1] }],
      nodes: [
        { name: "joint", translation: [0, 0, 0] },
        { name: "broken_skin_and_image", mesh: 0, skin: 0 },
      ],
      skins: [{ joints: [0] }],
      images: [{ uri: "data:image/png;base64" }],
      meshes: [
        {
          name: "panel",
          primitives: [
            { attributes: { POSITION: 0, JOINTS_0: 0, WEIGHTS_0: 1 } },
          ],
        },
      ],
      buffers: [{ uri: packed.uri, byteLength: packed.byteLength }],
      bufferViews: [
        { buffer: 0, byteOffset: packed.offsets[0], byteLength: positions.byteLength },
        { buffer: 0, byteOffset: packed.offsets[1], byteLength: weights.byteLength },
      ],
      accessors: [
        { bufferView: 0, componentType: 5126, count: 3, type: "VEC3", min: [0, 0, 0], max: [1, 1, 0] },
        { bufferView: 1, componentType: 5126, count: 3, type: "VEC4" },
      ],
    };

    const model: IAutoMovieModel = createExportModel();
    const errors: IAutoMovieExportError[] = [];
    const decoded = decodeExternalAppearance(
      model,
      "malformed-uri-skin.gltf",
      toGltfBytes(gltf),
      (): null => null,
      errors,
      "models[0]",
    );
    assert.ok(decoded !== null && decoded.selectedParts !== undefined);
    assert.equal(decoded.selectedParts.length, 1);
    const part: IAutoMovieModelPart = decoded.selectedParts[0]!;
    assert.equal(part.geometry.type, "mesh");
    assert.equal(part.geometry.mesh.skin, null);
    assert.ok(
      errors.some(
        (error): boolean =>
          error.kind === "binding" && error.path.includes("images[0].uri"),
      ),
    );
    assert.ok(
      errors.some(
        (error): boolean =>
          error.kind === "binding" &&
          error.reason.includes("The skin was read rigidly."),
      ),
    );
  });

  test.each([90, 45])("preserves sparse glTF morph target indices and transforms only moved vertices at %i degrees", (degrees: number): void => {
    const positions: Float32Array = new Float32Array([
      0, 0, 0,
      1, 0, 0,
      0, 1, 0,
    ]);
    const sparseIndices: Uint16Array = new Uint16Array([1]);
    const sparseDeltas: Float32Array = new Float32Array([0.5, -0.25, 0]);
    const packed = packBuffer([positions, sparseIndices, sparseDeltas]);
    const gltf: Record<string, unknown> = {
      asset: { version: "2.0" },
      scene: 0,
      scenes: [{ nodes: [0] }],
      nodes: [
        { name: "scaled", scale: [2, 1, 1], children: [1] },
        {
          name: "panel",
          rotation: degrees === 90
            ? [0, 0, Math.SQRT1_2, Math.SQRT1_2]
            : [0, 0, Math.sin(Math.PI / 8), Math.cos(Math.PI / 8)],
          mesh: 0,
        },
      ],
      meshes: [
        {
          name: "panel",
          extras: { targetNames: ["nudge"] },
          primitives: [
            {
              attributes: { POSITION: 0 },
              targets: [{ POSITION: 1 }],
            },
          ],
        },
      ],
      buffers: [{ uri: packed.uri, byteLength: packed.byteLength }],
      bufferViews: [
        { buffer: 0, byteOffset: packed.offsets[0], byteLength: positions.byteLength },
        { buffer: 0, byteOffset: packed.offsets[1], byteLength: sparseIndices.byteLength },
        { buffer: 0, byteOffset: packed.offsets[2], byteLength: sparseDeltas.byteLength },
      ],
      accessors: [
        { bufferView: 0, componentType: 5126, count: 3, type: "VEC3", min: [0, 0, 0], max: [1, 1, 0] },
        {
          componentType: 5126,
          count: 3,
          type: "VEC3",
          sparse: {
            count: 1,
            indices: { bufferView: 1, componentType: 5123 },
            values: { bufferView: 2 },
          },
        },
      ],
    };

    const model: IAutoMovieModel = createExportModel();
    const errors: IAutoMovieExportError[] = [];
    const decoded = decodeExternalAppearance(
      model,
      "sparse-morph.gltf",
      toGltfBytes(gltf),
      (): null => null,
      errors,
      "models[0]",
    );
    assert.ok(decoded !== null && decoded.selectedParts !== undefined);
    const part: IAutoMovieModelPart = decoded.selectedParts[0]!;
    assert.equal(part.geometry.type, "mesh");
    const target = part.geometry.mesh.targets?.[0];
    assert.ok(target !== undefined);
    assert.deepEqual(Array.from(target.indices ?? []), [1]);
    assert.equal(target.positions.length, 3);
    const [x, y, z] = target.positions;
    if (degrees === 90) {
      // The axes swap. The node retains its TRS and the deltas stay local.
      assert.ok(part.transform);
      assert.deepEqual(Array.from(target.positions), [0.5, -0.25, 0]);
      const { translation, rotation, scale } = part.transform;
      const world = AutoMovieGeometryMatrix4.transformDirection(
        AutoMovieGeometryMatrix4.compose(translation, rotation, scale),
        { x: x!, y: y!, z: z! },
      );
      assertVec3Close([world.x, world.y, world.z], [0.5, 0.5, 0], 1e-5);
    } else {
      // A 45-degree turn followed by nonuniform scale shears the axes.
      assert.equal(part.transform, null);
      assertVec3Close([x!, y!, z!], [1.5 * Math.SQRT1_2, 0.25 * Math.SQRT1_2, 0], 1e-5);
    }
  });
});
