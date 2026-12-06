import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { admitSubdivisionCage } from "./admitSubdivisionCage";
import { refineSubdivisionLevel } from "./refineSubdivisionLevel";

// Cube cage [-1, 1]^3: vertex i sits at (x, y, z) from bits 0, 1 and 2 of i; quads wind outward.
const CUBE_POSITIONS: number[] = Array.from({ length: 24 }, (_: unknown, at: number): number => 2 * ((Math.floor(at / 3) >> at % 3) & 1) - 1);
const CUBE_FACES: number[][] = [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]];

describe("refineSubdivisionLevel", () => {
  test("splits each cube corner into a child quad of vertex, edge, face and previous edge points", () => {
    const level = refineSubdivisionLevel(admitSubdivisionCage({ positions: CUBE_POSITIONS, faces: CUBE_FACES }));
    assert.deepEqual([level.cage, level.topology.vertexCount, level.topology.faceOffsets.length, level.topology.edgeSharpness.length], [false, 26, 25, 48]);
    // Corner 0 is vertex 0 on face 0, leaving along edge 0 and entering along edge 3.
    assert.deepEqual(level.topology.faceVertices.slice(0, 4), [0, 8, 20, 11]);
    assert.deepEqual([level.parameterU.slice(0, 4), level.parameterV.slice(0, 4)], [[0, 0.5, 0.5, 0], [0, 0, 0.5, 0.5]]);
  });

  test("gives each corner of a non-quad cage face its own unit square", () => {
    const level = refineSubdivisionLevel(admitSubdivisionCage({ positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], faces: [[0, 1, 2]] }));
    assert.deepEqual([level.parameterCorners, level.parameterU.slice(4, 8), level.parameterV.slice(4, 8)], [[0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2], [0, 1, 1, 0], [0, 0, 1, 1]]);
  });

  test("decays an interior crease on its two child edges and keeps boundaries infinitely sharp", () => {
    const level = refineSubdivisionLevel(admitSubdivisionCage({ positions: CUBE_POSITIONS, faces: CUBE_FACES, creases: [{ from: 0, to: 1, sharpness: 3 }] }));
    // Edge 3 (1-0) becomes child edges from vertex 0 and vertex 1 to edge point 11.
    const sharp: number[] = [];
    level.topology.edgeSharpness.forEach((s: number, e: number): void => {
      if (s > 0) sharp.push(level.topology.edgeVertices[2 * e]!, level.topology.edgeVertices[2 * e + 1]!, s);
    });
    assert.deepEqual(sharp.length, 6);
    assert.ok(sharp[2] === 2 && sharp[5] === 2 && [sharp[0], sharp[1], sharp[3], sharp[4]].every((v?: number): boolean => v === 0 || v === 1 || v === 11));
  });
});
