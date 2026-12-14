import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMesh, IAutoMovieResolvedBone } from "@automovie/interface";

import { prepareSkinMesh } from "./prepareSkinMesh";
import { prepareSkinMeshInto } from "./prepareSkinMeshInto";

const S: number = Math.SQRT1_2;

function resolved(x: number, y: number, z: number, yaw: boolean): IAutoMovieResolvedBone {
  const rotation = yaw ? { x: 0, y: S, z: 0, w: S } : { x: 0, y: 0, z: 0, w: 1 };
  return { bone: "hips", localRotation: rotation, worldPosition: { x, y, z }, worldRotation: rotation };
}

function close(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  for (const [i, value] of expected.entries()) assert.ok(Math.abs(actual[i]! - value) <= 1e-12, `[${i}]: received ${actual[i]}, expected ${value}`);
}

// One vertex at (1, 1, 0), bound wholly to the hips, with a +x morph target.
function mesh(method: "linear" | "dual-quaternion"): IAutoMovieMesh {
  return {
    positions: [1, 1, 0],
    normals: null,
    uvs: null,
    indices: null,
    skin: { joints: ["hips"], boneIndices: [0, 0, 0, 0], weights: [1, 0, 0, 0], method },
    targets: [{ name: "wide", positions: [1, 0, 0], normals: null }],
  };
}

describe("prepareSkinMesh", () => {
  for (const method of ["linear", "dual-quaternion"] as const)
    test(`carries each vertex with its bone by ${method} blending`, () => {
      const skin = prepareSkinMesh(mesh(method), [resolved(0, 1, 0, false)]);
      // A quarter turn about +y carries the offset (1, 0, 0) to (0, 0, -1).
      close(skin([resolved(0, 1, 0, true)]), [0, 1, -1]);
      // The morph moves the vertex to (2, 1, 0) before skinning.
      close(skin([resolved(0, 1, 0, true)], [1]), [0, 1, -2]);
    });

  test("refuses a mesh without a skin", () => {
    assert.throws(() => prepareSkinMesh({ ...mesh("linear"), skin: null }, []), /needs a mesh with a skin/);
  });

  test("evaluates roll helpers and writes directly into a caller Float64Array buffer", () => {
    const restBone: IAutoMovieResolvedBone = {
      bone: "leftUpperArm",
      localRotation: { x: 0, y: 0, z: 0, w: 1 },
      worldPosition: { x: 0, y: 1, z: 0 },
      worldRotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    const twistedBone: IAutoMovieResolvedBone = {
      bone: "leftUpperArm",
      localRotation: { x: 0, y: S, z: 0, w: S },
      worldPosition: { x: 0, y: 1, z: 0 },
      worldRotation: { x: 0, y: S, z: 0, w: S },
    };
    const helperMesh: IAutoMovieMesh = {
      positions: [1, 1, 0],
      normals: null,
      uvs: null,
      indices: null,
      skin: {
        joints: ["leftUpperArm", "leftUpperArmTwist"],
        rollHelpers: [
          {
            name: "leftUpperArmTwist",
            parent: "leftUpperArm",
            source: "leftUpperArm",
            rest: {
              translation: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
              scale: { x: 1, y: 1, z: 1 },
            },
            rollAxis: "y",
            weight: -1,
          },
        ],
        boneIndices: [1, 0, 0, 0],
        weights: [1, 0, 0, 0],
        method: "dual-quaternion",
      },
    };
    const skinInto = prepareSkinMeshInto(helperMesh, [restBone]);
    const out = new Float64Array(3);
    skinInto([twistedBone], out);
    // weight -1 cancels 100% of pure Y twist on the helper, keeping the vertex at (1, 1, 0).
    close(Array.from(out), [1, 1, 0]);
  });
});
