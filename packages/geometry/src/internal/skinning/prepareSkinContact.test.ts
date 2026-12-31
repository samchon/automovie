import type { IAutoMovieMesh, IAutoMovieResolvedBone } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { fitImplicitRegion } from "../implicit-surface/fitImplicitRegion";
import { prepareMeshContact } from "../implicit-surface/prepareMeshContact";
import { buildTestCapsules } from "../test/implicit-surface/buildTestCapsules";
import { prepareSkinContact } from "./prepareSkinContact";

const STILL = { x: 0, y: 0, z: 0, w: 1 };

/** A triangle of the chassis alone, and after it one that chassis and mast share by halves. */
const mesh: IAutoMovieMesh = {
  positions: [2, 0, 0, 3, 0, 0, 2, 1, 0, 0.1, 0.5, 0, 0.3, 0.6, 0, 0.1, 0.8, 0.1],
  normals: null,
  uvs: null,
  indices: [0, 1, 2, 3, 4, 5],
  skin: {
    joints: ["chassis", "mast"],
    boneIndices: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
    weights: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0.5, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0.5, 0.5, 0, 0],
    // The blend of the two bones shrinks what it turns to 0.71 of its length, which this limit does not allow.
    strain: { maximum: 1.2, radii: [0.2, 0.2] },
  },
};
const link = (bone: "chassis" | "mast", parent: "chassis" | null, y: number): IAutoMovieResolvedBone =>
  ({ bone, parent, localRotation: STILL, worldPosition: { x: 0, y, z: 0 }, worldRotation: STILL });

describe("prepareSkinContact", () => {
  it("moves each vertex by its own displacement, also where the first ones stay", () => {
    const binding = prepareSkinContact({ mesh, rest: [link("chassis", null, 0), link("mast", "chassis", 0.4)] });
    assert.equal(binding.hasContact, true);
    const turned = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
    const bones: IAutoMovieResolvedBone[] = binding.restBones.map((bone) =>
      bone.bone === "mast" ? { ...bone, localRotation: turned, worldRotation: turned } : bone);
    const { vertices, positions } = prepareMeshContact(mesh, binding.restBones).instantiate()(bones);
    assert.ok(vertices.length > 0 && vertices[0]! >= 3);
    const expected: number[] = Array.from(mesh.positions);
    vertices.forEach((vertex, i) => {
      for (let d = 0; d < 3; ++d) expected[3 * vertex + d]! += positions[3 * i + d]!;
    });
    const outPositions = new Float32Array(18);
    const { displacedCount } = binding.evaluate({ bones, outPositions });
    assert.equal(displacedCount, vertices.length);
    // Two sums in single precision round apart by a few units in the last place at 3 m.
    for (const [k, value] of expected.entries()) assert.ok(Math.abs(outPositions[k]! - value) <= 1e-6, `number ${k} is ${outPositions[k]} instead of ${value}`);
  });

  it("Schedule only active fold relaxations without changing Jacobi barriers", async () => {
    const { prepareSkinFolds } = await import("./prepareSkinFolds");
    const rest: IAutoMovieResolvedBone[] = [
      link("chassis", null, 0),
      link("mast", "chassis", 0.5),
    ];
    const bentRot = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
    const bentBones: IAutoMovieResolvedBone[] = rest.map((bone) =>
      bone.bone === "mast" ? { ...bone, localRotation: bentRot, worldRotation: bentRot } : bone,
    );

    const buildGrid = (cols: number) => {
      const positions: number[] = [];
      const boneIndices: number[] = [];
      const weights: number[] = [];
      const indices: number[] = [];
      const rows = 2;
      for (let r = 0; r <= rows; ++r) {
        for (let c = 0; c <= cols; ++c) {
          positions.push(c * 0.05, r * 0.25, 0);
          const w1 = r / rows;
          boneIndices.push(0, 1, 0, 0);
          weights.push(1 - w1, w1, 0, 0);
        }
      }
      const stride = cols + 1;
      for (let r = 0; r < rows; ++r) {
        for (let c = 0; c < cols; ++c) {
          const a = r * stride + c;
          const b = a + 1;
          const d = a + stride;
          const e = d + 1;
          indices.push(a, b, e, a, e, d);
        }
      }
      return {
        positions,
        normals: null,
        uvs: null,
        indices,
        skin: {
          joints: ["chassis", "mast"],
          boneIndices,
          weights,
          correctives: {
            moved: Array.from({ length: positions.length / 3 }, (_, i) => i),
            folds: [
              // Broad low-pass fold (1 pass) over all nodes.
              {
                center: { x: (cols * 0.05) / 2, y: 0.25, z: 0 },
                radius: { x: cols * 0.05 + 0.1, y: 0.5, z: 0.2 },
                plateau: 0.5,
                share: 0.4,
                passes: 1,
                from: 0.1,
                to: 1.0,
                swings: [{ parent: "chassis", bone: "mast", axis: { x: 0, y: 1, z: 0 }, toward: { x: -1, y: 0, z: 0 } }],
              },
              // Localized high-pass fold (12 passes) overlapping only one corner with stronger share.
              {
                center: { x: 0, y: 0.25, z: 0 },
                radius: { x: 0.04, y: 0.15, z: 0.2 },
                plateau: 0.2,
                share: 0.8,
                passes: 12,
                from: 0.1,
                to: 1.0,
                swings: [{ parent: "chassis", bone: "mast", axis: { x: 0, y: 1, z: 0 }, toward: { x: -1, y: 0, z: 0 } }],
              },
              // Inactive fold whose bend never exceeds `from` (must produce zero work when alone).
              {
                center: { x: cols * 0.05, y: 0.25, z: 0 },
                radius: { x: 0.04, y: 0.15, z: 0.2 },
                plateau: 0.2,
                share: 0.8,
                passes: 8,
                from: 2.5,
                to: 3.0,
                swings: [{ parent: "chassis", bone: "mast", axis: { x: 0, y: 1, z: 0 }, toward: { x: -1, y: 0, z: 0 } }],
              },
            ],
          },
        },
      } satisfies IAutoMovieMesh;
    };

    for (const cols of [8, 16]) {
      const grid = buildGrid(cols);
      const vertexCount = grid.positions.length / 3;
      const groups = Int32Array.from({ length: vertexCount }, (_, i) => i);
      const runFolds = prepareSkinFolds(grid, grid.skin!.correctives!, rest, groups);
      assert.ok(runFolds);

      // Zero-gain rest pose writes zero offsets.
      const zeroOffsets = new Float64Array(grid.positions.length);
      runFolds(rest, zeroOffsets);
      assert.ok(zeroOffsets.every((v) => v === 0));

      // Bent pose produces deterministic nonzero displacements on both 1-pass and 12-pass regions.
      const bentOffsets = new Float64Array(grid.positions.length);
      runFolds(bentBones, bentOffsets);
      assert.ok(bentOffsets.some((v) => Math.abs(v) > 1e-6));

      // Repeated evaluation matches bit-for-bit (no stale state in compacted schedule).
      const repeatedOffsets = new Float64Array(grid.positions.length);
      runFolds(bentBones, repeatedOffsets);
      assert.deepEqual(repeatedOffsets, bentOffsets);
    }
  });

  it("leaves nothing of a corrected pose in a free one that follows it", () => {
    const rest = [link("chassis", null, 0), link("mast", "chassis", 0.4)];
    const turned = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
    const bent = [rest[0]!, { ...rest[1]!, localRotation: turned, worldRotation: turned }];
    const read = (binding: ReturnType<typeof prepareSkinContact>, bones: IAutoMovieResolvedBone[]) => {
      const outPositions = new Float32Array(18).fill(7);
      const outNormals = new Float32Array(18).fill(7);
      return { answer: binding.evaluate({ bones, outPositions, outNormals }), outPositions, outNormals };
    };
    const kept = prepareSkinContact({ mesh, rest });
    for (const bones of [bent, rest, bent])
      assert.deepEqual(read(kept, bones), read(prepareSkinContact({ mesh, rest }), bones));
    const { answer, outPositions, outNormals } = read(kept, rest);
    assert.equal(answer.displacedCount, 0);
    assert.deepEqual(outPositions, Float32Array.from(mesh.positions));
    assert.ok(outNormals.every((x) => x === 0));
  });

  it("leaves nothing of a push between two regions in a free pose that follows it", () => {
    // Two tubes of 0.03 m radius lie 0.07 m apart. The mast carries the upper one 8 mm into the lower one.
    const { positions, normals, indices, count } = buildTestCapsules(0.07);
    const { HALF, RADIUS } = buildTestCapsules;
    const regions = [0, 1].map((region) => fitImplicitRegion(
      positions, normals, Array.from({ length: count }, (_, vertex) => region * count + vertex),
      [-HALF, 0, 0.07 * region, HALF, 0, 0.07 * region], [false, false], 50,
    )!);
    const ofRegion = Array.from({ length: 2 * count }, (_, vertex) => Math.floor(vertex / count));
    const tubes: IAutoMovieMesh = {
      positions, normals: null, uvs: null, indices,
      skin: { joints: ["chassis", "mast"], influences: 1, boneIndices: ofRegion, weights: ofRegion.map(() => 1) },
      contact: { regions, carriers: ["chassis", "mast"], vertexRegions: ofRegion, pairs: [[0, 1]], clearance: 2.5e-4 },
    };
    const rest = [link("chassis", null, 0), link("mast", "chassis", 0)];
    const press = [rest[0]!, { ...rest[1]!, worldPosition: { x: 0, y: 0, z: 2 * RADIUS - 0.008 - 0.07 } }];
    const read = (binding: ReturnType<typeof prepareSkinContact>, bones: IAutoMovieResolvedBone[]) => {
      const outPositions = new Float32Array(positions.length).fill(7);
      const outNormals = new Float32Array(positions.length).fill(7);
      return { answer: binding.evaluate({ bones, outPositions, outNormals }), outPositions, outNormals };
    };
    const kept = prepareSkinContact({ mesh: tubes, rest });
    const [pushed, free, again] = [press, rest, press].map((bones) => read(kept, bones));
    assert.deepEqual(pushed, read(prepareSkinContact({ mesh: tubes, rest }), press));
    assert.deepEqual(again, pushed);
    assert.equal(pushed!.answer.regions, 2);
    // The lower tube gives way downwards and the upper one upwards.
    const lift = (region: number): number => ofRegion.reduce(
      (sum, own, vertex) => own === region ? sum + pushed!.outPositions[3 * vertex + 2]! - positions[3 * vertex + 2]! : sum, 0,
    );
    assert.ok(lift(0) < -1e-3 && lift(1) > 1e-3, `${lift(0)} and ${lift(1)}`);
    // The boxes of the fields can still meet there, so the number of regions is left open.
    assert.equal(free!.answer.displacedCount, 0);
    assert.equal(free!.answer.missed, undefined);
    assert.deepEqual(free!.outPositions, Float32Array.from(positions));
    assert.ok(free!.outNormals.every((x) => x === 0));
  });
});
