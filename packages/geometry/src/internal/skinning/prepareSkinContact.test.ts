import type { IAutoMovieMesh, IAutoMovieResolvedBone } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { prepareMeshContact } from "../implicit-surface/prepareMeshContact";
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
});
