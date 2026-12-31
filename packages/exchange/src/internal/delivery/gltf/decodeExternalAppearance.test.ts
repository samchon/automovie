import {
  AutoMovieGeometryMatrix4,
  AutoMovieGeometryPicture,
} from "@automovie/geometry";
import type {
  IAutoMovieExportError,
  IAutoMovieExportRequest,
  IAutoMovieExportResource,
  IAutoMovieExportSource,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieSceneDisplay,
} from "@automovie/interface";
import { type Document, type Node, WebIO } from "@gltf-transform/core";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { AutoMovieExport } from "../../../index";
import { createExportModel } from "../../test/export/createExportModel";
import { createSkinRig } from "../../test/export/createSkinRig";
import { decodeExternalAppearance } from "./decodeExternalAppearance";
import { readExternalAsset } from "./readExternalAsset";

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
      readExternalAsset(toGltfBytes(gltf), (): null => null),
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
      readExternalAsset(toGltfBytes(gltf), (): null => null),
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

    // Rigid child of translated/rotated carrier joint recovers exact local offset via AutoMovieGeometryMatrix4.invert.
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
      readExternalAsset(toGltfBytes(gltf), (): null => null),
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
      readExternalAsset(toGltfBytes(gltf), (): null => null),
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
      readExternalAsset(toGltfBytes(gltf), (): null => null),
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
      readExternalAsset(toGltfBytes(gltf), (): null => null),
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
      readExternalAsset(toGltfBytes(gltf), (): null => null),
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
      readExternalAsset(toGltfBytes(gltf), (): null => null),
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
      readExternalAsset(toGltfBytes(gltf), (): null => null),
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

  test("preserves morph target slot order for sparse and dense NORMAL-only targets and reports unsupported semantics", (): void => {
    const positions: Float32Array = new Float32Array([
      0, 0, 0,
      1, 0, 0,
      0, 1, 0,
    ]);
    const normals: Float32Array = new Float32Array([
      0, 0, 1,
      0, 0, 1,
      0, 0, 1,
    ]);
    const sparseIdx: Uint16Array = new Uint16Array([1]);
    const sparseNormDelta: Float32Array = new Float32Array([0.25, 0, 0]);
    const posDelta: Float32Array = new Float32Array([
      0, 0.5, 0,
      0, 0.5, 0,
      0, 0.5, 0,
    ]);
    const denseNormDelta: Float32Array = new Float32Array([
      0, 0.125, 0,
      0, 0.125, 0,
      0, 0.125, 0,
    ]);
    const tangentDelta: Float32Array = new Float32Array([
      0.1, 0, 0,
      0.1, 0, 0,
      0.1, 0, 0,
    ]);
    const packed = packBuffer([
      positions,
      normals,
      sparseIdx,
      sparseNormDelta,
      posDelta,
      denseNormDelta,
      tangentDelta,
    ]);
    const gltf: Record<string, unknown> = {
      asset: { version: "2.0" },
      scene: 0,
      scenes: [{ nodes: [0] }],
      nodes: [{ name: "morph_card", mesh: 0 }],
      meshes: [
        {
          name: "card",
          extras: {
            targetNames: ["sparse_normal_only", "pos_shift", "dense_normal_only", "tangent_only"],
          },
          primitives: [
            {
              attributes: { POSITION: 0, NORMAL: 1 },
              targets: [
                { NORMAL: 2 },
                { POSITION: 3 },
                { NORMAL: 4 },
                { TANGENT: 5 },
              ],
            },
          ],
        },
      ],
      buffers: [{ uri: packed.uri, byteLength: packed.byteLength }],
      bufferViews: [
        { buffer: 0, byteOffset: packed.offsets[0], byteLength: positions.byteLength },
        { buffer: 0, byteOffset: packed.offsets[1], byteLength: normals.byteLength },
        { buffer: 0, byteOffset: packed.offsets[2], byteLength: sparseIdx.byteLength },
        { buffer: 0, byteOffset: packed.offsets[3], byteLength: sparseNormDelta.byteLength },
        { buffer: 0, byteOffset: packed.offsets[4], byteLength: posDelta.byteLength },
        { buffer: 0, byteOffset: packed.offsets[5], byteLength: denseNormDelta.byteLength },
        { buffer: 0, byteOffset: packed.offsets[6], byteLength: tangentDelta.byteLength },
      ],
      accessors: [
        { bufferView: 0, componentType: 5126, count: 3, type: "VEC3", min: [0, 0, 0], max: [1, 1, 0] },
        { bufferView: 1, componentType: 5126, count: 3, type: "VEC3" },
        {
          componentType: 5126,
          count: 3,
          type: "VEC3",
          sparse: {
            count: 1,
            indices: { bufferView: 2, componentType: 5123 },
            values: { bufferView: 3 },
          },
        },
        { bufferView: 4, componentType: 5126, count: 3, type: "VEC3" },
        { bufferView: 5, componentType: 5126, count: 3, type: "VEC3" },
        { bufferView: 6, componentType: 5126, count: 3, type: "VEC3" },
      ],
    };

    const model: IAutoMovieModel = createExportModel();
    const errors: IAutoMovieExportError[] = [];
    const decoded = decodeExternalAppearance(
      model,
      "normal-only-morphs.gltf",
      readExternalAsset(toGltfBytes(gltf), (): null => null),
      errors,
      "models[0]",
    );
    assert.ok(decoded !== null && decoded.selectedParts !== undefined);
    const part: IAutoMovieModelPart = decoded.selectedParts[0]!;
    assert.equal(part.geometry.type, "mesh");
    const targets = part.geometry.mesh.targets;
    assert.ok(targets !== undefined && targets.length === 4);

    // Slot 0: sparse NORMAL-only retains sparse indices and matching zero position deltas.
    assert.equal(targets[0]!.name, "sparse_normal_only");
    assert.deepEqual(Array.from(targets[0]!.indices ?? []), [1]);
    assert.deepEqual(Array.from(targets[0]!.positions), [0, 0, 0]);
    assert.deepEqual(Array.from(targets[0]!.normals ?? []), [0.25, 0, 0]);

    // Slot 1: POSITION target stays at slot 1 (never shifted to slot 0).
    assert.equal(targets[1]!.name, "pos_shift");
    assert.deepEqual(Array.from(targets[1]!.positions), Array.from(posDelta));
    assert.equal(targets[1]!.normals, null);

    // Slot 2: dense NORMAL-only creates matching zero position deltas.
    assert.equal(targets[2]!.name, "dense_normal_only");
    assert.equal(targets[2]!.indices, undefined);
    assert.deepEqual(Array.from(targets[2]!.positions), new Array<number>(9).fill(0));
    assert.deepEqual(Array.from(targets[2]!.normals ?? []), Array.from(denseNormDelta));

    // Slot 3: TANGENT-only keeps a zero slot and reports unsupported semantics.
    assert.equal(targets[3]!.name, "tangent_only");
    assert.deepEqual(Array.from(targets[3]!.indices ?? []), []);
    assert.deepEqual(Array.from(targets[3]!.positions), []);
    assert.ok(
      errors.some(
        (error: IAutoMovieExportError): boolean =>
          error.path.includes("meshes[0].primitives[0].targets[3]") &&
          error.reason.includes("TANGENT"),
      ),
    );
  });

  test.each(["gltf", "glb"] as const)(
    "carries node.weights ahead of mesh.weights across shared-mesh instances in %s delivery",
    async (format: "gltf" | "glb"): Promise<void> => {
      const positions: Float32Array = new Float32Array([
        0, 0, 0,
        1, 0, 0,
        0, 1, 0,
      ]);
      const normals: Float32Array = new Float32Array([
        0, 0, 1,
        0, 0, 1,
        0, 0, 1,
      ]);
      const normDelta: Float32Array = new Float32Array([
        0.25, 0, 0,
        0.25, 0, 0,
        0.25, 0, 0,
      ]);
      const posDelta: Float32Array = new Float32Array([
        0, 0.5, 0,
        0, 0.5, 0,
        0, 0.5, 0,
      ]);
      const packed = packBuffer([positions, normals, normDelta, posDelta]);
      const sourceDoc: Record<string, unknown> = {
        asset: { version: "2.0" },
        scene: 0,
        scenes: [{ nodes: [0, 1] }],
        nodes: [
          { name: "inherits_mesh_weights", mesh: 0 },
          { name: "overrides_node_weights", mesh: 0, weights: [0.125, 0.75] },
        ],
        meshes: [
          {
            name: "shared_card",
            weights: [0.5, 0.25],
            extras: { targetNames: ["normal_only", "lift"] },
            primitives: [
              {
                attributes: { POSITION: 0, NORMAL: 1 },
                targets: [{ NORMAL: 2 }, { POSITION: 3 }],
              },
            ],
          },
        ],
        buffers: [{ uri: packed.uri, byteLength: packed.byteLength }],
        bufferViews: [
          { buffer: 0, byteOffset: packed.offsets[0], byteLength: positions.byteLength },
          { buffer: 0, byteOffset: packed.offsets[1], byteLength: normals.byteLength },
          { buffer: 0, byteOffset: packed.offsets[2], byteLength: normDelta.byteLength },
          { buffer: 0, byteOffset: packed.offsets[3], byteLength: posDelta.byteLength },
        ],
        accessors: [
          { bufferView: 0, componentType: 5126, count: 3, type: "VEC3", min: [0, 0, 0], max: [1, 1, 0] },
          { bufferView: 1, componentType: 5126, count: 3, type: "VEC3" },
          { bufferView: 2, componentType: 5126, count: 3, type: "VEC3" },
          { bufferView: 3, componentType: 5126, count: 3, type: "VEC3" },
        ],
      };

      const extBytes: Uint8Array<ArrayBuffer> = toGltfBytes(sourceDoc);
      const resource: IAutoMovieExportResource = {
        id: "shared-weights.gltf",
        mimeType: "model/gltf+json",
        digest: AutoMovieGeometryPicture.digestAutoMovieBytes(extBytes),
        bytes: extBytes.byteLength,
        distributable: true,
      };
      const baseModel: IAutoMovieModel = createExportModel();
      const model: IAutoMovieModel = {
        ...baseModel,
        origin: "imported",
        asset: resource.id,
        imported: {
          lod: [{ level: "base", asset: resource.id, digest: resource.digest }],
          assets: [{ path: resource.id, digest: resource.digest }],
        },
      };
      const stage: IAutoMovieSceneDisplay = {
        id: "stage",
        name: null,
        cameras: [],
        lights: [],
        nodes: [
          {
            id: "inst",
            model: model.id,
            transform: {
              translation: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
              scale: { x: 1, y: 1, z: 1 },
            },
            pose: null,
            motion: null,
          },
        ],
      };
      const generation: IAutoMovieExportSource.IGeneration = {
        revision: "r1",
        basis: "right-handed-y-up",
        metersPerUnit: 1,
        captureBytes: extBytes.byteLength,
        models: [model],
        scenes: [stage],
        clips: [],
        resources: [resource],
        production: null,
        outcomes: [],
        release(): void {},
      };
      const exportRequest: IAutoMovieExportRequest = {
        type: "selection",
        scene: "stage",
        revision: "r1",
        evaluation: { type: "rest" },
        placements: [{ id: "inst", parts: null }],
        target: {
          format,
          recipient: "glTF Transform 4.5",
          extensions: [],
          influences: 4,
        },
        allow: [{ feature: "geometry", loss: "approximated", source: null }],
        required: ["geometry"],
        budgets: [
          {
            feature: "geometry",
            metric: "position-m",
            maximum: 0.000001,
            coverage: "sampled",
          },
        ],
        limits: { captureBytes: 1_000_000, outputBytes: 1_000_000, samples: 100 },
      };

      const admitted = AutoMovieExport.admit({
        source: { acquire: (): IAutoMovieExportSource.IGeneration => generation },
        request: exportRequest,
      });
      assert.ok(admitted.success, admitted.success ? "" : JSON.stringify(admitted.errors));
      const prepared = await admitted.value.prepare(
        async (asked: IAutoMovieExportResource): Promise<Uint8Array | null> =>
          asked.id === resource.id ? extBytes : null,
      );
      assert.ok(prepared.success, prepared.success ? "" : JSON.stringify(prepared.errors));
      const written = prepared.value.write();
      assert.ok(written.success, written.success ? "" : JSON.stringify(written.errors));

      const io: WebIO = new WebIO();
      let exportedDoc: Document;
      if (format === "glb") {
        exportedDoc = await io.readBinary(written.value.files[0]!.bytes);
      } else {
        const jsonFile = written.value.files.find((file): boolean =>
          file.name.endsWith(".gltf"),
        )!;
        const resources: Record<string, Uint8Array<ArrayBuffer>> = {};
        for (const file of written.value.files)
          if (file !== jsonFile) resources[file.name] = file.bytes;
        exportedDoc = await io.readJSON({
          json: JSON.parse(new TextDecoder().decode(jsonFile.bytes)),
          resources,
        });
      }
      const meshNodes: Node[] = exportedDoc
        .getRoot()
        .listNodes()
        .filter((node: Node): boolean => node.getMesh() !== null);
      assert.equal(meshNodes.length, 2);
      // Both nodes of the file show the one mesh that was written.
      assert.equal(exportedDoc.getRoot().listMeshes().length, 1);
      // Instance 0 inherits mesh.weights [0.5, 0.25]; instance 1 overrides via node.weights [0.125, 0.75].
      assert.deepEqual(
        meshNodes.map((node: Node): number[] => node.getWeights()),
        [
          [0.5, 0.25],
          [0.125, 0.75],
        ],
      );
      // Both instances preserve slot 0 (NORMAL-only with zero POSITION) and slot 1 (POSITION).
      for (const node of meshNodes) {
        const targets = node.getMesh()!.listPrimitives()[0]!.listTargets();
        assert.equal(targets.length, 2);
        assert.deepEqual(
          Array.from(targets[0]!.getAttribute("POSITION")!.getArray()!),
          new Array<number>(9).fill(0),
        );
        assert.equal(targets[0]!.getAttribute("NORMAL")!.getArray()![0], 0.25);
        assert.equal(targets[1]!.getAttribute("POSITION")!.getArray()![1], 0.5);
      }
    },
  );

  test("reads a file once for all models that show it", async (): Promise<void> => {
    const positions: Float32Array = new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]);
    const packed = packBuffer([positions]);
    const bytes: Uint8Array<ArrayBuffer> = toGltfBytes({
      asset: { version: "2.0" },
      nodes: [{ name: "shown_twice", mesh: 0 }],
      meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
      buffers: [{ uri: packed.uri, byteLength: packed.byteLength }],
      bufferViews: [{ buffer: 0, byteLength: positions.byteLength }],
      accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: "VEC3", min: [0, 0, 0], max: [1, 1, 0] }],
    });
    const resource: IAutoMovieExportResource = {
      id: "twice.gltf",
      mimeType: "model/gltf+json",
      digest: AutoMovieGeometryPicture.digestAutoMovieBytes(bytes),
      bytes: bytes.byteLength,
      distributable: true,
    };
    const models: readonly IAutoMovieModel[] = ["first", "second"].map((id): IAutoMovieModel => ({
      ...createExportModel(),
      id,
      origin: "imported",
      asset: resource.id,
      imported: {
        lod: [{ level: "base", asset: resource.id, digest: resource.digest }],
        assets: [{ path: resource.id, digest: resource.digest }],
      },
    }));
    const admitted = AutoMovieExport.admit({
      source: {
        acquire: (): IAutoMovieExportSource.IGeneration => ({
          revision: "r1",
          basis: "right-handed-y-up",
          metersPerUnit: 1,
          captureBytes: bytes.byteLength,
          models: [...models],
          scenes: [{
            id: "stage",
            name: null,
            cameras: [],
            lights: [],
            nodes: models.map(({ id }): IAutoMovieSceneDisplay["nodes"][number] => ({
              id: `${id}-placed`,
              model: id,
              transform: {
                translation: { x: 0, y: 0, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
                scale: { x: 1, y: 1, z: 1 },
              },
              pose: null,
              motion: null,
            })),
          }],
          clips: [],
          resources: [resource],
          production: null,
          outcomes: [],
          release(): void {},
        }),
      },
      request: {
        type: "selection",
        scene: "stage",
        revision: "r1",
        evaluation: { type: "rest" },
        placements: models.map(({ id }) => ({ id: `${id}-placed`, parts: null })),
        target: { format: "gltf", recipient: "glTF Transform 4.5", extensions: [], influences: 4 },
        allow: [{ feature: "geometry", loss: "approximated", source: null }],
        required: ["geometry"],
        budgets: [],
        limits: { captureBytes: 1_000_000, outputBytes: 1_000_000, samples: 100 },
      },
    });
    assert.ok(admitted.success);
    const parse = vi.spyOn(JSON, "parse");
    try {
      const prepared = await admitted.value.prepare(async (): Promise<Uint8Array> => bytes);
      assert.ok(prepared.success, prepared.success ? "" : JSON.stringify(prepared.errors));
      // Once total for both its referenced URIs and its content across all models sharing it.
      assert.equal(parse.mock.calls.filter(([text]): boolean => text.includes("shown_twice") && text.includes("bufferViews")).length, 1);
      const written = prepared.value.write();
      assert.ok(written.success);
      const { nodes } = JSON.parse(new TextDecoder().decode(
        written.value.files.find(({ name }): boolean => name.endsWith(".gltf"))!.bytes,
      ));
      assert.equal(nodes.filter((node: { mesh?: number }): boolean => node.mesh !== undefined).length, 2);
    } finally {
      parse.mockRestore();
    }
  });

  test("records an explicit primitive and accessor finding when VEC4 COLOR_0 drops vertex alpha", (): void => {
    const positions: Float32Array = new Float32Array([
      0, 0, 0,
      1, 0, 0,
      0, 1, 0,
    ]);
    const zeroAlphaColors: Float32Array = new Float32Array([
      0.8, 0.4, 0.2, 0,
      0.8, 0.4, 0.2, 0,
      0.8, 0.4, 0.2, 0,
    ]);
    const opaqueColors: Float32Array = new Float32Array([
      0.8, 0.4, 0.2, 1,
      0.8, 0.4, 0.2, 1,
      0.8, 0.4, 0.2, 1,
    ]);

    const makeDoc = (colorValues: Float32Array): Uint8Array<ArrayBuffer> => {
      const packed = packBuffer([positions, colorValues]);
      return toGltfBytes({
        asset: { version: "2.0" },
        scene: 0,
        scenes: [{ nodes: [0] }],
        nodes: [{ name: "masked_tri", mesh: 0 }],
        materials: [{ name: "cutout", alphaMode: "MASK", alphaCutoff: 0.5 }],
        meshes: [
          {
            name: "tri",
            primitives: [
              { attributes: { POSITION: 0, COLOR_0: 1 }, material: 0 },
            ],
          },
        ],
        buffers: [{ uri: packed.uri, byteLength: packed.byteLength }],
        bufferViews: [
          { buffer: 0, byteOffset: packed.offsets[0], byteLength: positions.byteLength },
          { buffer: 0, byteOffset: packed.offsets[1], byteLength: colorValues.byteLength },
        ],
        accessors: [
          { bufferView: 0, componentType: 5126, count: 3, type: "VEC3", min: [0, 0, 0], max: [1, 1, 0] },
          { bufferView: 1, componentType: 5126, count: 3, type: "VEC4" },
        ],
      });
    };

    const model: IAutoMovieModel = createExportModel();
    const maskErrors: IAutoMovieExportError[] = [];
    const masked = decodeExternalAppearance(
      model,
      "masked-alpha.gltf",
      readExternalAsset(makeDoc(zeroAlphaColors), (): null => null),
      maskErrors,
      "models[0]",
    );
    assert.ok(masked !== null && masked.selectedParts !== undefined);
    const part: IAutoMovieModelPart = masked.selectedParts[0]!;
    assert.equal(part.geometry.type, "mesh");
    assert.equal(part.geometry.mesh.colors?.length, 9);
    assert.ok(
      maskErrors.some(
        (error: IAutoMovieExportError): boolean =>
          error.path === "models[0].meshes[0].primitives[0].attributes.COLOR_0" &&
          error.reason.includes("accessors[1]"),
      ),
    );

    const opaqueErrors: IAutoMovieExportError[] = [];
    const opaque = decodeExternalAppearance(
      model,
      "opaque-alpha.gltf",
      readExternalAsset(makeDoc(opaqueColors), (): null => null),
      opaqueErrors,
      "models[0]",
    );
    assert.ok(opaque !== null);
    assert.equal(opaqueErrors.length, 0);
  });

  /** A triangle with two values of each vertex, whose document takes `change`. */
  function panel(change: Record<string, unknown>): {
    readonly decoded: ReturnType<typeof decodeExternalAppearance>;
    readonly told: readonly string[];
  } {
    const positions: Float32Array = new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]);
    const pairs: Float32Array = new Float32Array([0, 0, 1, 0, 0, 1]);
    const packed = packBuffer([positions, pairs]);
    const errors: IAutoMovieExportError[] = [];
    const decoded = decodeExternalAppearance(
      createExportModel(),
      "panel.gltf",
      readExternalAsset(
        toGltfBytes({
          asset: { version: "2.0" },
          nodes: [{ name: "panel", mesh: 0 }],
          meshes: [{ primitives: [{ attributes: { POSITION: 0 }, material: 0 }] }],
          buffers: [{ uri: packed.uri, byteLength: packed.byteLength }],
          bufferViews: [
            { buffer: 0, byteOffset: packed.offsets[0], byteLength: positions.byteLength },
            { buffer: 0, byteOffset: packed.offsets[1], byteLength: pairs.byteLength },
          ],
          accessors: [
            { bufferView: 0, componentType: 5126, count: 3, type: "VEC3", min: [0, 0, 0], max: [1, 1, 0] },
            { bufferView: 1, componentType: 5126, count: 3, type: "VEC2" },
            { componentType: 5126, count: 3, type: "VEC3", min: [0, 0, 0], max: [1, 1, 0] },
            { componentType: 5123, count: 3, type: "SCALAR" },
          ],
          ...change,
        }),
        (): null => null,
      ),
      errors,
      "models[0]",
    );
    return { decoded, told: errors.map(({ path }): string => path.slice("models[0].".length)) };
  }

  test("draws a material without an alphaMode as opaque, whatever its alpha", (): void => {
    const { decoded, told } = panel({
      materials: [{ pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 0.5] } }],
    });
    const [material] = decoded!.materials.values();
    assert.deepEqual([material!.alphaMode, material!.opacity], ["opaque", 0.5]);
    assert.deepEqual(told, []);
  });

  test("tells each member of a material that it does not read, and each texture that leads nowhere", (): void => {
    const { decoded, told } = panel({
      textures: [{}],
      materials: [{
        pbrMetallicRoughness: { baseColorTexture: { index: 0 } },
        normalTexture: { index: 4 },
        occlusionTexture: { strength: 0.5 },
        extensions: {
          KHR_materials_clearcoat: { clearcoatFactor: 1, clearcoatTexture: { index: 0 } },
          KHR_materials_specular: { specularFactor: 0.5, specularColorFactor: [1, 1, 1], extras: {} },
          KHR_materials_iridescence: { iridescenceFactor: 1 },
        },
      }],
    });
    assert.deepEqual([...told].sort(), [
      "materials[0].extensions.KHR_materials_clearcoat.clearcoatTexture",
      "materials[0].extensions.KHR_materials_iridescence",
      "materials[0].normalTexture",
      "materials[0].occlusionTexture",
      "materials[0].pbrMetallicRoughness.baseColorTexture",
    ]);
    const [material] = decoded!.materials.values();
    assert.deepEqual([material!.clearcoat, material!.specularIntensity, material!.baseColorTexture], [1, 0.5, null]);
    // A specular colour other than white is no default.
    assert.deepEqual(
      panel({ materials: [{ extensions: { KHR_materials_specular: { specularColorFactor: [1, 0.5, 1] } } }] }).told,
      ["materials[0].extensions.KHR_materials_specular.specularColorFactor"],
    );
  });

  test("multiplies the emission by its strength and keeps the hue of one past white", (): void => {
    const glow = (emissiveStrength: number, emissiveFactor: readonly number[] = [0.5, 0.25, 0]): [number[] | null, readonly string[]] => {
      const { decoded, told } = panel({
        materials: [{ emissiveFactor, extensions: { KHR_materials_emissive_strength: { emissiveStrength } } }],
      });
      const [material] = decoded!.materials.values();
      const emissive = material!.emissive;
      return [emissive === null ? null : [emissive.r, emissive.g, emissive.b], told];
    };
    assert.deepEqual(glow(1.5), [[0.75, 0.375, 0], []]);
    assert.deepEqual(glow(0), [null, []]);
    assert.deepEqual(glow(4), [
      [1, 0.5, 0],
      ["materials[0].extensions.KHR_materials_emissive_strength.emissiveStrength"],
    ]);
    assert.deepEqual(glow(1, [4, 1, 0]), [[1, 0.25, 0], ["materials[0].emissiveFactor"]]);
  });

  test("tells vertex colours of another width and a material that the file lacks", (): void => {
    const { decoded, told } = panel({
      meshes: [{ primitives: [{ attributes: { POSITION: 0, COLOR_0: 1 }, material: 7 }] }],
    });
    assert.deepEqual(told, [
      "meshes[0].primitives[0].attributes.COLOR_0",
      "meshes[0].primitives[0].material",
    ]);
    const [part] = decoded!.selectedParts!;
    assert.equal(part!.material, null);
    assert.ok(part!.geometry.type === "mesh" && part!.geometry.mesh.colors === undefined);
  });

  test("leaves out a mesh that only a compressed stream holds, and reads one that the file holds as well", (): void => {
    const extensions: Record<string, unknown> = {
      KHR_draco_mesh_compression: { bufferView: 1, attributes: { POSITION: 0 } },
    };
    const { decoded, told } = panel({
      meshes: [{ primitives: [
        { attributes: { POSITION: 2 }, extensions },
        { attributes: { POSITION: 0 }, indices: 3, extensions },
        { attributes: { POSITION: 0 }, extensions },
      ] }],
    });
    assert.deepEqual(told, [0, 1].map((primitive: number): string =>
      `meshes[0].primitives[${primitive}].extensions.KHR_draco_mesh_compression`));
    assert.equal(decoded!.selectedParts!.length, 1);
  });

  test("tells an extension that the file requires and this reader does not know", (): void => {
    const { decoded, told } = panel({
      extensionsRequired: ["KHR_texture_transform", "EXT_mesh_gpu_instancing", "KHR_materials_unlit"],
      materials: [{ extensions: { KHR_materials_unlit: {} } }],
    });
    assert.deepEqual([...told].sort(), [
      "extensionsRequired[1]",
      "materials[0].extensions.KHR_materials_unlit",
    ]);
    assert.equal(decoded!.selectedParts!.length, 1);
  });

  test("binds external rig nodes only by explicit caller mappings, never by node name or silent format roles, and reports unmapped skin joints", (): void => {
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
    const gltf: Record<string, unknown> = {
      asset: { version: "2.0" },
      scene: 0,
      scenes: [{ nodes: [0, 2, 4] }],
      nodes: [
        { name: "mixamorig:Hips", children: [1] },
        { name: "alias_prop", mesh: 0 },
        { name: "hips", children: [3] },
        { name: "same_name_prop", mesh: 0 },
        { name: "skinned_body", mesh: 1, skin: 0 },
      ],
      skins: [{ joints: [2] }],
      meshes: [
        {
          name: "tri",
          primitives: [{ attributes: { POSITION: 0 } }],
        },
        {
          name: "skinned_tri",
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
        { bufferView: 0, componentType: 5126, count: 3, type: "VEC3", min: [0, 0, 0], max: [1, 1, 0] },
        { bufferView: 1, componentType: 5123, count: 3, type: "VEC4" },
        { bufferView: 2, componentType: 5126, count: 3, type: "VEC4" },
      ],
    };

    const model: IAutoMovieModel = {
      ...createExportModel(),
      rig: createSkinRig([
        ["hips", null, 0, 1, 0],
        ["spine", "hips", 0, 0.3, 0],
      ]),
    };

    // Without declared or caller mapping, neither alias nor identical node name binds,
    // and the unmapped skin joint is reported in findings.
    const unmappedErrors: IAutoMovieExportError[] = [];
    const unmapped = decodeExternalAppearance(
      model,
      "undeclared-names.gltf",
      readExternalAsset(toGltfBytes(gltf), (): null => null),
      unmappedErrors,
      "models[0]",
    );
    assert.ok(unmapped !== null && unmapped.selectedParts !== undefined);
    const aliasPart = unmapped.selectedParts.find(
      (part: IAutoMovieModelPart): boolean => part.id.startsWith("alias_prop"),
    );
    const sameNamePart = unmapped.selectedParts.find(
      (part: IAutoMovieModelPart): boolean => part.id.startsWith("same_name_prop"),
    );
    assert.ok(aliasPart !== undefined && sameNamePart !== undefined);
    assert.equal(aliasPart.attachedBone, null);
    assert.equal(sameNamePart.attachedBone, null);
    assert.ok(
      unmappedErrors.some(
        (error: IAutoMovieExportError): boolean =>
          error.path === "models[0].skins[0].joints[0]" &&
          error.reason.includes("unmapped"),
      ),
      JSON.stringify(unmappedErrors),
    );

    // Format-declared VRM humanoid roles stay source data and do NOT silently bind
    // to model.rig links without an explicit caller jointMapping.
    const vrmGltf: Record<string, unknown> = {
      ...gltf,
      extensions: {
        VRMC_vrm: {
          specVersion: "1.0",
          humanoid: { humanBones: { hips: { node: 2 } } },
        },
      },
    };
    const vrmAsset = readExternalAsset(toGltfBytes(vrmGltf), (): null => null);
    assert.ok(typeof vrmAsset !== "string");
    assert.equal(vrmAsset.mappings.length, 1);
    assert.equal(vrmAsset.mappings[0]!.vocabulary, "vrm");
    assert.deepEqual(vrmAsset.mappings[0]!.entries, [{ joint: "hips", node: 2 }]);

    const vrmErrors: IAutoMovieExportError[] = [];
    const vrmDecoded = decodeExternalAppearance(
      model,
      "declared-vrm.gltf",
      vrmAsset,
      vrmErrors,
      "models[0]",
    );
    assert.ok(vrmDecoded !== null && vrmDecoded.selectedParts !== undefined);
    const vrmProp = vrmDecoded.selectedParts.find(
      (part: IAutoMovieModelPart): boolean => part.id.startsWith("same_name_prop"),
    );
    assert.equal(vrmProp?.attachedBone, null);
    assert.ok(
      vrmErrors.some(
        (error: IAutoMovieExportError): boolean =>
          error.path === "models[0].skins[0].joints[0]" &&
          error.reason.includes("unmapped"),
      ),
      JSON.stringify(vrmErrors),
    );

    // Inline data-URI image findings are emitted once (not duplicated by a second decode).
    const badInlineGltf: Record<string, unknown> = {
      ...gltf,
      images: [{ uri: "data:image/png;base64,!!!invalid!!!" }],
    };
    const badInlineAsset = readExternalAsset(
      toGltfBytes(badInlineGltf),
      (): null => null,
    );
    assert.ok(typeof badInlineAsset !== "string");
    assert.equal(
      badInlineAsset.findings.filter(
        ({ path }): boolean => path === "images[0].uri",
      ).length,
      1,
      JSON.stringify(badInlineAsset.findings),
    );

    // Explicit caller joint mapping binds an unrelated non-human rig cleanly.
    const craneGltf: Record<string, unknown> = {
      ...gltf,
      nodes: [
        { name: "ArmNodeA", children: [1] },
        { name: "bucket_prop", mesh: 0 },
        { name: "ArmNodeB", children: [3] },
        { name: "cable_prop", mesh: 0 },
        { name: "crane_skin", mesh: 1, skin: 0 },
      ],
    };
    const craneModel: IAutoMovieModel = {
      ...createExportModel(),
      rig: createSkinRig([
        ["boom", null, 0, 1, 0],
        ["stick", "boom", 0, 0.5, 0],
      ]),
    };
    const craneErrors: IAutoMovieExportError[] = [];
    const craneDecoded = decodeExternalAppearance(
      craneModel,
      "caller-mapped-crane.gltf",
      readExternalAsset(toGltfBytes(craneGltf), (): null => null),
      craneErrors,
      "models[0]",
      {
        name: "crane",
        entries: [
          { from: "ArmNodeA", to: "boom" },
          { from: "ArmNodeB", to: "stick" },
        ],
      },
    );
    assert.ok(craneDecoded !== null && craneDecoded.selectedParts !== undefined);
    assert.equal(craneErrors.length, 0);
    const bucket = craneDecoded.selectedParts.find(
      (part: IAutoMovieModelPart): boolean => part.id.startsWith("bucket_prop"),
    );
    const cable = craneDecoded.selectedParts.find(
      (part: IAutoMovieModelPart): boolean => part.id.startsWith("cable_prop"),
    );
    assert.equal(bucket?.attachedBone, "boom");
    assert.equal(cable?.attachedBone, "stick");
  });
});
