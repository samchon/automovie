import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMesh,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometrySkinning } from "../../skinning/AutoMovieGeometrySkinning";
import { prepareSkinJacobians } from "./prepareSkinJacobians";
import { prepareSkinEvaluation } from "./prepareSkinEvaluation";
import { prepareSkinMeshInto } from "./prepareSkinMeshInto";

function turn(axis: [number, number, number], angle: number): IAutoMovieQuaternion {
  const s: number = AutoMovieGeometryMath.sin(angle / 2);
  return { x: axis[0] * s, y: axis[1] * s, z: axis[2] * s, w: AutoMovieGeometryMath.cos(angle / 2) };
}

function bone(
  name: string,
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
      joints: ["chassis", "mast"],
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
    bone("chassis", 1, turn([0, 1, 0], 0)),
    bone("mast", 1.2, turn([0, 1, 0], 0)),
  ];
  const posed: IAutoMovieResolvedBone[] = [
    bone("chassis", 1, turn([0, 1, 0], 0.5)),
    bone("mast", 1.2, turn([Math.SQRT1_2, 0, Math.SQRT1_2], 1.1)),
  ];
  for (const method of ["linear", "dual-quaternion"] as const)
    test(`the public ${method} writer shares the requested prefix and recovers after a bad pose`, (): void => {
      const source = mesh(method);
      const write = AutoMovieGeometrySkinning.prepareSkinMeshInto(source, rest);
      const independent = AutoMovieGeometrySkinning.prepareSkinJacobians(source, rest);
      const subset = Int32Array.of(2, 0, 1);
      const offsets = Float64Array.of(0.01, 0.04, 0, 0.05, -0.03, 0, -0.01, 0.02, 0.01);
      const copy = offsets.slice();
      const out = new Float64Array(9);
      const first = write(posed, out, [0.5], subset, offsets).slice();
      assert.throws(() => write(posed.slice(0, 1), out, [0.5], subset, offsets), /mast.*missing/u);
      const prefix: Float64Array[] = [];
      const expected: Float64Array[] = [];
      let visits = 0;
      for (const bones of [posed, rest, posed.slice().reverse(), posed]) {
        const measured = bones.map((entry) => ({
          ...entry, get worldRotation() { ++visits; return entry.worldRotation; },
        }));
        const before = new Float64Array(20).fill(42);
        const matrices = before.subarray(1, 19);
        const baseline = AutoMovieGeometrySkinning.prepareSkinMeshInto(source, rest)(bones, new Float64Array(9), [0.5], subset, offsets);
        assert.equal(write(measured, out, [0.5], subset, offsets, matrices), out);
        assert.deepEqual(out, baseline);
        assert.deepEqual([before[0], before[19]], [42, 42]);
        prefix.push(matrices);
        expected.push(independent(bones, subset.subarray(0, 2), new Float64Array(18)));
      }
      assert.equal(visits, 8);
      assert.deepEqual(offsets, copy);
      assert.deepEqual(subset, Int32Array.of(2, 0, 1));
      assert.deepEqual(out, first);
      assert.deepEqual(prefix, expected);
    });

  test("the public skin writer rejects partial or excess derivative rows before writing", (): void => {
    const write = AutoMovieGeometrySkinning.prepareSkinMeshInto(mesh("linear"), rest);
    const subset = Int32Array.of(1);
    const points = new Float64Array(9).fill(42);
    for (const length of [8, 18]) {
      const matrices = new Float64Array(length).fill(55);
      assert.throws(() => write(posed, points, undefined, subset, undefined, matrices), RangeError);
      assert.deepEqual(points, new Float64Array(9).fill(42));
      assert.deepEqual(matrices, new Float64Array(length).fill(55));
    }
    write(posed, points, undefined, subset, undefined, new Float64Array(9));
    assert.notEqual(points[3], 42);
    assert.equal(points[0], 42);
    assert.equal(points[6], 42);
  });

  for (const method of ["linear", "dual-quaternion"] as const)
    test(`one ${method} blend carries positions and a prefix of derivatives together`, (): void => {
      const source = mesh(method);
      const single = prepareSkinEvaluation(source, rest);
      const positions = prepareSkinMeshInto(source, rest);
      const matrices = prepareSkinJacobians(source, rest);
      const subset = Int32Array.of(2, 0, 1);
      const prefix = subset.subarray(0, 2);
      const offsets = Float64Array.of(0.01, 0.04, 0, 0.05, -0.03, 0, -0.01, 0.02, 0.01);
      const work = { single: 0, separate: 0 };
      const counted = (bones: IAutoMovieResolvedBone[], key: keyof typeof work) =>
        bones.map((bone) => ({ ...bone, get worldRotation() { ++work[key]; return bone.worldRotation; } }));
      assert.throws(() => single(posed.slice(0, 1)), /mast.*missing/u);
      for (const bones of [posed, rest, posed.slice().reverse(), posed]) {
        const checked = counted(bones, "separate");
        const expected = positions(checked, new Float64Array(9), [0.5], subset, offsets);
        const expectedMatrices = matrices(checked, prefix, new Float64Array(18));
        const points = new Float64Array(9);
        const scratch = new Float64Array(20).fill(42);
        single(counted(bones, "single"), undefined, offsets)(subset, scratch.subarray(1, 19), points, [0.5]);
        assert.deepEqual(points, expected);
        assert.deepEqual(scratch.subarray(1, 19), expectedMatrices);
        assert.deepEqual([scratch[0], scratch[19]], [42, 42]);
      }
      assert.deepEqual(work, { single: 8, separate: 16 });
    });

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
});
