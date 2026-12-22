import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMesh,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { prepareSkinJacobians } from "./prepareSkinJacobians";
import { prepareSkinMeshInto } from "./prepareSkinMeshInto";

function turn(axis: [number, number, number], angle: number): IAutoMovieQuaternion {
  const s: number = Math.sin(angle / 2);
  return { x: axis[0] * s, y: axis[1] * s, z: axis[2] * s, w: Math.cos(angle / 2) };
}

function bone(
  name: AutoMovieHumanoidBone,
  y: number,
  rotation: IAutoMovieQuaternion,
): IAutoMovieResolvedBone {
  return {
    bone: name,
    localRotation: rotation,
    worldPosition: { x: 0, y, z: 0 },
    worldRotation: rotation,
  };
}

// Three vertices shared by two bones in different proportions, with a target
// moving each by its own displacement.
function mesh(method: "linear" | "dual-quaternion"): IAutoMovieMesh {
  return {
    positions: [0.1, 1.05, 0.02, -0.05, 1.12, 0.04, 0.03, 1.25, -0.06],
    normals: null,
    uvs: null,
    indices: null,
    skin: {
      joints: ["hips", "spine"],
      boneIndices: [0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0],
      weights: [1, 0, 0, 0, 0.3, 0.7, 0, 0, 0.6, 0.4, 0, 0],
      method,
    },
    targets: [
      {
        name: "shift",
        positions: [0.01, -0.02, 0.005, -0.004, 0.003, 0.02, 0.015, 0.01, -0.01],
        normals: null,
      },
    ],
  };
}

describe("prepareSkinJacobians", () => {
  const rest: IAutoMovieResolvedBone[] = [
    bone("hips", 1, turn([0, 1, 0], 0)),
    bone("spine", 1.2, turn([0, 1, 0], 0)),
  ];
  const posed: IAutoMovieResolvedBone[] = [
    bone("hips", 1, turn([0, 1, 0], 0.5)),
    bone("spine", 1.2, turn([Math.SQRT1_2, 0, Math.SQRT1_2], 1.1)),
  ];
  for (const method of ["linear", "dual-quaternion"] as const)
    test(`carries a rest displacement as ${method} skinning does`, () => {
      const source: IAutoMovieMesh = mesh(method);
      const skin = prepareSkinMeshInto(source, rest);
      const base: Float64Array = skin(posed, new Float64Array(9)).slice();
      const moved: Float64Array = skin(posed, new Float64Array(9), [1]);
      const jacobians: Float64Array = prepareSkinJacobians(source, rest)(
        posed,
        [0, 1, 2],
        new Float64Array(27),
      );
      const delta: readonly number[] | Float32Array =
        source.targets![0]!.positions;
      for (let v: number = 0; v < 3; ++v)
        for (let row: number = 0; row < 3; ++row) {
          let carried: number = 0;
          for (let column: number = 0; column < 3; ++column)
            carried += jacobians[9 * v + 3 * row + column]! * delta[3 * v + column]!;
          const expected: number = moved[3 * v + row]! - base[3 * v + row]!;
          assert.ok(
            Math.abs(carried - expected) <= 1e-12,
            `vertex ${v} row ${row}: ${carried} against ${expected}`,
          );
        }
    });

  test("refuses a mesh without a skin", () => {
    assert.throws(
      () => prepareSkinJacobians({ ...mesh("linear"), skin: null }, rest),
      /need a mesh with a skin/,
    );
  });

  test("evaluates 10000 vertices across 10 frames for linear and dual-quaternion skinning", () => {
    const count: number = 10000;
    const positions: number[] = new Array<number>(count * 3);
    const boneIndices: number[] = new Array<number>(count * 4);
    const weights: number[] = new Array<number>(count * 4);
    for (let v: number = 0; v < count; ++v) {
      positions[3 * v] = Math.sin(v * 0.01) * 0.2;
      positions[3 * v + 1] = 1.0 + (v / count) * 0.4;
      positions[3 * v + 2] = Math.cos(v * 0.01) * 0.2;
      const w0: number = 0.2 + 0.6 * ((v % 100) / 100);
      boneIndices[4 * v] = 0;
      boneIndices[4 * v + 1] = 1;
      boneIndices[4 * v + 2] = 0;
      boneIndices[4 * v + 3] = 0;
      weights[4 * v] = w0;
      weights[4 * v + 1] = 1 - w0;
      weights[4 * v + 2] = 0;
      weights[4 * v + 3] = 0;
    }
    for (const method of ["linear", "dual-quaternion"] as const) {
      const large: IAutoMovieMesh = {
        positions,
        normals: null,
        uvs: null,
        indices: null,
        skin: { joints: ["hips", "spine"], boneIndices, weights, method },
      };
      const skin = prepareSkinMeshInto(large, rest);
      const out: Float64Array = new Float64Array(count * 3);
      for (let f: number = 0; f < 10; ++f) {
        const framePose: IAutoMovieResolvedBone[] = [
          bone("hips", 1, turn([0, 1, 0], 0.1 * f)),
          bone("spine", 1.2, turn([Math.SQRT1_2, 0, Math.SQRT1_2], 0.15 * f)),
        ];
        skin(framePose, out);
      }
      assert.ok(Math.abs(out[0]!) < 10 && Math.abs(out[3 * (count - 1) + 1]!) < 10);
    }
  });
});
