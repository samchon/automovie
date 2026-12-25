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
});
