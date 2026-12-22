import { AutoMovieGeometryMatrix4 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { collapseGltfSkinWeights } from "./collapseGltfSkinWeights";
import { conjugateJointRotationFrame } from "./conjugateJointRotationFrame";

describe("collapseGltfSkinWeights", (): void => {
  test("returns original arrays zero-copy when rig has no helper joints", (): void => {
    const jointIndices: Uint16Array = new Uint16Array([0, 1, 2, 0]);
    const jointWeights: Float32Array = new Float32Array([0.5, 0.3, 0.2, 0]);
    const result = collapseGltfSkinWeights({
      controlJointCount: 3,
      controlJointIndices: new Int32Array([0, 1, 2]),
      vertexCount: 1,
      jointIndices,
      jointWeights,
      stride: 4,
      maxInfluences: 4,
    });
    assert.equal(result.collapsed, false);
    assert.equal(result.jointIndices, jointIndices);
    assert.equal(result.jointWeights, jointWeights);
    assert.equal(result.maxDiscardedWeight, 0);
  });

  test("losslessly folds multiple limb twist helpers onto their owning control bone before top-4 truncation", (): void => {
    // 4 control joints (0..3) + 2 twist helpers (4 -> 1, 5 -> 1) + 1 helper (6 -> 2).
    // Vertex 0 has 6 nonzero entries across 8 slots that reduce to 4 control bones with 0 loss!
    const result = collapseGltfSkinWeights({
      controlJointCount: 4,
      controlJointIndices: new Int32Array([0, 1, 2, 3, 1, 1, 2]),
      vertexCount: 2,
      stride: 8,
      maxInfluences: 4,
      jointIndices: new Uint16Array([
        0, 1, 4, 5, 2, 6, 3, 0,
        4, 5, 6, 0, 0, 0, 0, 0,
      ]),
      jointWeights: new Float64Array([
        0.1, 0.15, 0.2, 0.15, 0.1, 0.15, 0.15, 0,
        0.25, 0.25, 0.5, 0, 0, 0, 0, 0,
      ]),
    });
    assert.equal(result.collapsed, true);
    assert.equal(result.stride, 4);
    assert.equal(result.maxDiscardedWeight, 0);

    // Vertex 0: control 1 gets 0.15+0.2+0.15 = 0.50; control 2 gets 0.1+0.15 = 0.25;
    // control 3 gets 0.15; control 0 gets 0.10. Sum = 1.0 exactly.
    assert.deepEqual(Array.from(result.jointIndices.slice(0, 4)), [1, 2, 3, 0]);
    const w0: number[] = Array.from(result.jointWeights.slice(0, 4));
    assert.ok(Math.abs(w0[0]! - 0.5) < 1e-15);
    assert.ok(Math.abs(w0[1]! - 0.25) < 1e-15);
    assert.ok(Math.abs(w0[2]! - 0.15) < 1e-15);
    assert.ok(Math.abs(w0[3]! - 0.1) < 1e-15);
    assert.ok(Math.abs(w0.reduce((a, b) => a + b, 0) - 1) < 1e-15);

    // Vertex 1: tie between control 1 (0.5) and control 2 (0.5) breaks deterministically to ascending index [1, 2].
    assert.deepEqual(Array.from(result.jointIndices.slice(4, 8)), [1, 2, 0, 0]);
    assert.deepEqual(Array.from(result.jointWeights.slice(4, 8)), [0.5, 0.5, 0, 0]);
  });

  test("truncates and renormalizes after helper folding when more than maxInfluences control bones remain", (): void => {
    // 5 control bones + 1 helper (5 -> 4). Control 4 has 0.15 + 0.15 = 0.30, surviving top-4!
    const result = collapseGltfSkinWeights({
      controlJointCount: 5,
      controlJointIndices: new Int32Array([0, 1, 2, 3, 4, 4]),
      vertexCount: 1,
      stride: 6,
      maxInfluences: 4,
      jointIndices: new Uint16Array([0, 1, 2, 3, 4, 5]),
      jointWeights: new Float64Array([0.25, 0.2, 0.15, 0.1, 0.15, 0.15]),
    });
    assert.equal(result.collapsed, true);
    assert.deepEqual(Array.from(result.jointIndices), [4, 0, 1, 2]);
    assert.ok(Math.abs(result.maxDiscardedWeight - 0.1) < 1e-15);
    const sum: number = Array.from(result.jointWeights).reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(sum - 1) < 1e-15);
    assert.ok(Math.abs(result.jointWeights[0]! - 0.3 / 0.9) < 1e-15);
  });

  test("conjugateJointRotationFrame satisfies R(B r_bone) = B R(r_bone) B^T and exact round-trip", (): void => {
    const half: number = 0.37;
    const q = { x: Math.sin(half) * 0.6, y: Math.sin(half) * 0.8, z: 0, w: Math.cos(half) };
    const m4: number[] = AutoMovieGeometryMatrix4.compose(
      { x: 0, y: 0, z: 0 },
      q,
      { x: 1, y: 1, z: 1 },
    );
    // Column-major 4x4 to row-major 3x3 orthogonal basis B.
    const basis: number[] = [
      m4[0]!, m4[4]!, m4[8]!,
      m4[1]!, m4[5]!, m4[9]!,
      m4[2]!, m4[6]!, m4[10]!,
    ];
    const rBone = { x: 0.4, y: -0.25, z: 0.65 };
    const rWorld = conjugateJointRotationFrame(basis, rBone, "boneToWorld");
    const back = conjugateJointRotationFrame(basis, rWorld, "worldToBone");
    assert.ok(Math.hypot(back.x - rBone.x, back.y - rBone.y, back.z - rBone.z) < 1e-15);
    // Magnitude (rotation angle) is invariant under orthogonal conjugation.
    const normBone: number = Math.hypot(rBone.x, rBone.y, rBone.z);
    const normWorld: number = Math.hypot(rWorld.x, rWorld.y, rWorld.z);
    assert.ok(Math.abs(normWorld - normBone) < 1e-15);
  });
});
