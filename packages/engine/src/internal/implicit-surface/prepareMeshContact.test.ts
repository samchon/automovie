import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieImplicitRegion,
  IAutoMovieMesh,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { AutoMovieEngineImplicitSkinning } from "../../skinning/AutoMovieEngineImplicitSkinning";
import { prepareMeshSelfContact } from "../mesh-crossing/prepareMeshSelfContact";
import { prepareSkinMeshInto } from "../skinning/prepareSkinMeshInto";
import {
  TEST_CAPSULE_HALF,
  TEST_CAPSULE_RADIUS,
  buildTestCapsules,
} from "../test/implicit-surface/buildTestCapsules";
import { fitImplicitRegion } from "./fitImplicitRegion";
import { prepareMeshContact } from "./prepareMeshContact";

function turn(
  axis: [number, number, number],
  angle: number,
): IAutoMovieQuaternion {
  const s: number = Math.sin(angle / 2);
  return {
    x: axis[0] * s,
    y: axis[1] * s,
    z: axis[2] * s,
    w: Math.cos(angle / 2),
  };
}

function bone(
  name: AutoMovieHumanoidBone,
  position: [number, number, number],
  rotation: IAutoMovieQuaternion,
): IAutoMovieResolvedBone {
  return {
    bone: name,
    localRotation: rotation,
    worldPosition: { x: position[0], y: position[1], z: position[2] },
    worldRotation: rotation,
  };
}

// Tube A rides the hips; tube B rests 7 cm above it, shared 0.7 to 0.3
// between the spine and the chest, so its skinning is blended.
const LIFT: number = 0.07;
const capsules = buildTestCapsules(LIFT);
const count: number = capsules.count;
const rest: IAutoMovieResolvedBone[] = [
  bone("hips", [0, 0, 0], turn([1, 0, 0], 0)),
  bone("spine", [0, 0, LIFT], turn([1, 0, 0], 0)),
  bone("chest", [0.05, 0, LIFT], turn([1, 0, 0], 0)),
];

function mesh(method: "linear" | "dual-quaternion"): IAutoMovieMesh {
  const boneIndices: number[] = [];
  const weights: number[] = [];
  for (let v: number = 0; v < 2 * count; ++v)
    if (v < count) {
      boneIndices.push(0, 0, 0, 0);
      weights.push(1, 0, 0, 0);
    } else {
      boneIndices.push(1, 2, 0, 0);
      weights.push(0.7, 0.3, 0, 0);
    }
  const vertexRegions: number[] = Array.from(
    { length: 2 * count },
    (_, v: number): number => (v < count ? 0 : 1),
  );
  const regions: IAutoMovieImplicitRegion[] = [0, 1].map(
    (r: number): IAutoMovieImplicitRegion => {
      const z: number = r * LIFT;
      const field: IAutoMovieImplicitRegion | null = fitImplicitRegion(
        capsules.positions,
        capsules.normals,
        Array.from({ length: count }, (_, v: number): number => r * count + v),
        [-TEST_CAPSULE_HALF, 0, z, TEST_CAPSULE_HALF, 0, z],
        [false, false],
        50,
      );
      assert.ok(field !== null);
      return field;
    },
  );
  return {
    positions: capsules.positions,
    normals: null,
    uvs: null,
    indices: capsules.indices,
    skin: { joints: ["hips", "spine", "chest"], boneIndices, weights, method },
    contact: {
      regions,
      carriers: ["hips", "spine"],
      vertexRegions,
      pairs: [[0, 1]],
      clearance: 2.5e-4,
    },
  };
}

// B lowered 8 mm into A and turned; the chest turns a little further.
const posed: IAutoMovieResolvedBone[] = [
  rest[0]!,
  bone("spine", [0, 0, 2 * TEST_CAPSULE_RADIUS - 0.008], turn([0, 0, 1], 0.2)),
  bone(
    "chest",
    [0.05, 0, 2 * TEST_CAPSULE_RADIUS - 0.008],
    turn([0, 0.6, 0.8], 0.25),
  ),
];

describe("prepareMeshContact", () => {
  for (const method of ["linear", "dual-quaternion"] as const)
    test(`skins its rest displacements onto the crease by ${method} skinning`, () => {
      const source: IAutoMovieMesh = mesh(method);
      const skin = prepareSkinMeshInto(source, rest);
      const positions: Float64Array = skin(
        posed,
        new Float64Array(6 * count),
      ).slice();
      const resolved: AutoMovieEngineImplicitSkinning.IDisplacement =
        prepareMeshContact(source, rest).instantiate()(posed);
      assert.ok(resolved.vertices.length > 0);

      // Skinning the rest displacements as a sparse target lands each moved
      // vertex on its projection.
      const displaced: IAutoMovieMesh = {
        ...source,
        targets: [
          {
            name: "contact",
            indices: [...resolved.vertices],
            positions: [...resolved.positions],
            normals: null,
          },
        ],
      };
      const landed: Float64Array = prepareSkinMeshInto(displaced, rest)(
        posed,
        new Float64Array(6 * count),
        [1],
      );
      const expected: Float64Array = positions.slice();
      resolved.vertices.forEach((v: number, at: number): void => {
        for (let k: number = 0; k < 3; ++k)
          expected[3 * v + k] =
            expected[3 * v + k]! + resolved.shifts[3 * at + k]!;
      });
      for (let i: number = 0; i < expected.length; ++i)
        assert.ok(
          Math.abs(landed[i]! - expected[i]!) <= 1e-12,
          `[${i}]: ${landed[i]} against ${expected[i]}`,
        );

      const half: number = capsules.indices.length / 6;
      const crossings = (at: Float64Array): number =>
        prepareMeshSelfContact(source)(at).crossings.filter(
          (c): boolean => c.triangle < half !== c.other < half,
        ).length;
      assert.ok(crossings(positions) > 0);
      assert.equal(crossings(landed), 0);
    });

  /**
   * @evidence contracts/development/common.md#meaningful-documentation Separate instances see a press, separation and repeated contact.
   * @evidence contracts/development/testing.md#behavioral-verification The separated pose has a getter on a joint that influences skin without carrying a field. Reading it fails the test.
   * @evidence contracts/development/testing.md#independent-expectations The separated bounds cannot overlap. Replaying the same pose restores its sparse membership and displacement within one picometre, well below the projection stopping distance.
   */
  test("gates skinning by posed bounds and isolates two projectors", (): void => {
    const source: IAutoMovieMesh = mesh("linear");
    const prepared: AutoMovieEngineImplicitSkinning.IMeshContact =
      prepareMeshContact(source, rest);
    const first: AutoMovieEngineImplicitSkinning.IProjectMeshContact =
      prepared.instantiate();
    const second: AutoMovieEngineImplicitSkinning.IProjectMeshContact =
      prepared.instantiate();
    const pressed: AutoMovieEngineImplicitSkinning.IDisplacement = first(posed);
    assert.ok(pressed.vertices.length > 0);
    // The chest influences the skin but carries no field. A separated pose
    // should never consult its transform.
    const far: IAutoMovieResolvedBone[] = [
      rest[0]!,
      bone("spine", [0, 0, 1], turn([1, 0, 0], 0)),
      {
        ...rest[2]!,
        get worldPosition(): never {
          throw new Error("skinned outside the field bounds");
        },
      },
    ];
    assert.equal(second(far).regions, 0);
    assert.equal(first(far).vertices.length, 0);
    for (const repeated of [second(posed), first(posed)]) {
      assert.deepEqual(repeated.vertices, pressed.vertices);
      for (const key of ["positions", "shifts"] as const) {
        assert.equal(repeated[key].length, pressed[key].length);
        repeated[key].forEach((value: number, i: number): void => {
          assert.ok(Math.abs(value - pressed[key][i]!) <= 1e-12);
        });
      }
    }
  });

  test("refuses a mesh without contact or with an unknown carrier", () => {
    const source: IAutoMovieMesh = mesh("linear");
    assert.throws(
      () => prepareMeshContact({ ...source, contact: undefined }, rest),
      /needs a mesh with contact/,
    );
    assert.throws(
      () =>
        prepareMeshContact(
          {
            ...source,
            contact: { ...source.contact!, carriers: ["hips", "neck"] },
          },
          rest,
        ),
      /carrier neck is not a rest bone/,
    );
  });
});
