import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import type { IExternalAsset } from "../../delivery/gltf/IExternalAsset";
import { readExternalPrimitive } from "../../delivery/gltf/readExternalPrimitive";
import type { IGltfStructure } from "../IGltfStructure";
import { readGltfMorphTargets } from "./readGltfMorphTargets";

describe("readGltfMorphTargets", (): void => {
  function makeStructure(
    accessors: readonly Record<string, unknown>[],
    bufferViews: readonly Record<string, unknown>[] = [],
    payloads: readonly Uint8Array[] = [],
  ): IGltfStructure {
    return {
      source: {
        accessors: [...accessors],
        bufferViews: [...bufferViews],
        payloads: [...payloads],
      },
    } as unknown as IGltfStructure;
  }

  test("rejects oversized implicit-zero morph accessors before allocation while preserving valid slots", (): void => {
    // Three base vertices; slot 0 declares 2^31 implicit-zero POSITION deltas (48 GiB if allocated),
    // slot 1 declares a valid 3-vertex implicit-zero POSITION with an oversized 2^31 NORMAL,
    // and slot 2 declares a valid sparse 3-vertex POSITION delta.
    const sparseIndexBytes = new Uint8Array(Uint16Array.of(1).buffer);
    const sparseValueBytes = new Uint8Array(Float32Array.of(0.25, -0.5, 0.75).buffer);
    const payload = new Uint8Array(sparseIndexBytes.length + sparseValueBytes.length);
    payload.set(sparseIndexBytes, 0);
    payload.set(sparseValueBytes, sparseIndexBytes.length);

    const structure = makeStructure(
      [
        { componentType: 5126, count: 2 ** 31, type: "VEC3" },
        { componentType: 5126, count: 3, type: "VEC3" },
        { componentType: 5126, count: 2 ** 31, type: "VEC3" },
        {
          componentType: 5126,
          count: 3,
          type: "VEC3",
          sparse: {
            count: 1,
            indices: { bufferView: 0, componentType: 5123 },
            values: { bufferView: 1 },
          },
        },
        {
          componentType: 5126,
          count: 4,
          type: "VEC3",
          sparse: {
            count: 1,
            indices: { bufferView: 0, componentType: 5123 },
            values: { bufferView: 1 },
          },
        },
      ],
      [
        { buffer: 0, byteOffset: 0, byteLength: sparseIndexBytes.length },
        { buffer: 0, byteOffset: sparseIndexBytes.length, byteLength: sparseValueBytes.length },
      ],
      [payload],
    );

    const findings: IAutoMovieGltfInspection.IFinding[] = [];
    const targets = readGltfMorphTargets(
      structure,
      [
        { POSITION: 0 },
        { POSITION: 1, NORMAL: 2 },
        { POSITION: 3 },
        { POSITION: 4 },
        { NORMAL: 2 },
      ],
      ["huge-pos", "zero-pos-huge-norm", "sparse-ok", "sparse-mismatch", "huge-norm-only"],
      3,
      0,
      0,
      findings,
    );
    assert.ok(targets !== undefined);
    assert.equal(targets.length, 5);
    assert.deepEqual(
      targets.map(({ name }) => name),
      ["huge-pos", "zero-pos-huge-norm", "sparse-ok", "sparse-mismatch", "huge-norm-only"],
    );
    // Slot 0: rejected before allocation, preserved as empty zero slot.
    assert.equal(targets[0]!.positions.length, 0);
    assert.equal(targets[0]!.normals, null);
    // Slot 1: valid 3-vertex implicit-zero POSITION succeeds, oversized NORMAL dropped.
    assert.deepEqual(Array.from(targets[1]!.positions), new Array<number>(9).fill(0));
    assert.equal(targets[1]!.normals, null);
    // Slot 2: valid sparse VEC3 stays compact.
    assert.deepEqual(Array.from(targets[2]!.indices ?? []), [1]);
    assert.deepEqual(Array.from(targets[2]!.positions), [0.25, -0.5, 0.75]);
    // Slot 3 & 4: mismatched sparse POSITION and standalone oversized NORMAL rejected before allocation.
    assert.equal(targets[3]!.positions.length, 0);
    assert.equal(targets[4]!.positions.length, 0);
    assert.deepEqual(
      findings.map(({ path }) => path),
      [
        "meshes[0].primitives[0].targets[0].POSITION",
        "meshes[0].primitives[0].targets[1].NORMAL",
        "meshes[0].primitives[0].targets[3].POSITION",
        "meshes[0].primitives[0].targets[4].NORMAL",
      ],
    );

    // Missing bufferView on a vertex-count-matching morph accessor must still be rejected as a finding.
    const badViewFindings: IAutoMovieGltfInspection.IFinding[] = [];
    const badViewTargets = readGltfMorphTargets(
      makeStructure([{ bufferView: 99, componentType: 5126, count: 3, type: "VEC3" }]),
      [{ POSITION: 0 }],
      ["bad-view"],
      3,
      0,
      0,
      badViewFindings,
    );
    assert.ok(badViewTargets !== undefined && badViewTargets[0]!.positions.length === 0);
    assert.equal(badViewFindings.length, 1);

    // Entry-point check through readExternalPrimitive: 3 base vertices with 2^31 implicit-zero morph target.
    const basePosBytes = new Uint8Array(Float32Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0).buffer);
    const asset = {
      structure: makeStructure(
        [
          { bufferView: 0, componentType: 5126, count: 3, type: "VEC3" },
          { componentType: 5126, count: 2 ** 31, type: "VEC3" },
        ],
        [{ buffer: 0, byteOffset: 0, byteLength: basePosBytes.length }],
        [basePosBytes],
      ),
      materials: { materials: new Map(), bakedUvTransforms: new Map() },
      primitives: new Map(),
    } as unknown as IExternalAsset;
    const decoded = readExternalPrimitive(
      asset,
      { primitives: [{ attributes: { POSITION: 0 }, targets: [{ POSITION: 1 }] }] },
      0,
      0,
    );
    assert.ok(decoded.geometry !== null && decoded.geometry.type === "mesh");
    assert.equal(decoded.geometry.mesh.targets?.length, 1);
    assert.equal(decoded.geometry.mesh.targets?.[0]!.positions.length, 0);
    assert.deepEqual(
      decoded.findings.map(({ path }) => path),
      ["meshes[0].primitives[0].targets[0].POSITION"],
    );
  });
});
