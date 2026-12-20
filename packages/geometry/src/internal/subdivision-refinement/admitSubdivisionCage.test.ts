import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSubdivisionCage } from "@automovie/interface";
import { admitSubdivisionCage } from "./admitSubdivisionCage";

// Cube cage [-1, 1]^3: vertex i sits at (x, y, z) from bits 0, 1 and 2 of i; quads wind outward.
const CUBE_POSITIONS: number[] = Array.from({ length: 24 }, (_: unknown, at: number): number => 2 * ((Math.floor(at / 3) >> at % 3) & 1) - 1);
const CUBE_FACES: number[][] = [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]];
// Two unit quads side by side in z = 0, sharing edge 1-4.
const STRIP: IAutoMovieSubdivisionCage = { positions: [0, 0, 0, 1, 0, 0, 2, 0, 0, 0, 1, 0, 1, 1, 0, 2, 1, 0], faces: [[0, 1, 4, 3], [1, 2, 5, 4]] };

describe("admitSubdivisionCage", () => {
  test("copies the cage and gives quads unit-square corners and other faces their corner ordinals", () => {
    const cage = { positions: [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 2, 0, 0], faces: [[0, 1, 2, 3], [1, 4, 2]] };
    const level = admitSubdivisionCage(cage);
    assert.notEqual(level.positions, cage.positions);
    assert.deepEqual(
      [level.cage, level.parameterFaces, level.parameterCorners, level.parameterU, level.parameterV, level.uvs],
      [true, [0, 0, 0, 0, 1, 1, 1], [-1, -1, -1, -1, 0, 1, 2], [0, 1, 1, 0, 0, 0, 0], [0, 0, 1, 1, 0, 0, 0], null],
    );
  });

  test("applies each crease to its edge only", () => {
    const level = admitSubdivisionCage({ positions: CUBE_POSITIONS, faces: CUBE_FACES, creases: [{ from: 1, to: 0, sharpness: 3 }] });
    assert.deepEqual(level.topology.edgeSharpness, [0, 0, 0, 3, 0, 0, 0, 0, 0, 0, 0, 0]);
  });

  test("carries authored UVs per corner beside an interior crease", () => {
    const uvs: number[] = [0, 0, 0.5, 0, 1, 0, 0, 1, 0.5, 1, 1, 1];
    const level = admitSubdivisionCage({ ...STRIP, uvs, uvFaces: STRIP.faces, creases: [{ from: 4, to: 1, sharpness: 2 }] });
    assert.equal(level.topology.edgeSharpness[1], 2);
    assert.deepEqual([level.uvs, level.cornerUvs], [uvs, STRIP.faces.flat()]);
  });

  test("refuses unpaired UV buffers, misshaped UV faces and UVs shared across vertices", () => {
    const uvs: number[] = [0, 0, 0.5, 0, 1, 0, 0, 1, 0.5, 1, 1, 1];
    assert.throws(() => admitSubdivisionCage({ ...STRIP, uvs }), /uvs and uvFaces must be given together/);
    assert.throws(() => admitSubdivisionCage({ ...STRIP, uvs: [0, 0, 1], uvFaces: STRIP.faces }), /uvs must hold u, v pairs/);
    assert.throws(() => admitSubdivisionCage({ ...STRIP, uvs, uvFaces: [[0, 1, 4], [1, 2, 5, 4]] }), /must name one UV per corner/);
    assert.throws(() => admitSubdivisionCage({ ...STRIP, uvs, uvFaces: [[0, 1, 4, 6], [1, 2, 5, 4]] }), /must index a cage UV/);
    assert.throws(() => admitSubdivisionCage({ ...STRIP, uvs, uvFaces: [[0, 1, 4, 3], [1, 2, 5, 1]] }), /uv 1 is used by vertices 1 and 4/);
    assert.throws(() => admitSubdivisionCage({ ...STRIP, uvs: [...uvs, 9, 9], uvFaces: STRIP.faces }), /uv 6 is used by no face corner/);
  });

  test("refuses malformed positions, faces and creases", () => {
    const faces: number[][] = CUBE_FACES;
    const positions: number[] = CUBE_POSITIONS;
    assert.throws(() => admitSubdivisionCage({ positions: [], faces }), /at least one vertex/);
    assert.throws(() => admitSubdivisionCage({ positions, faces: [] }), /at least one face/);
    assert.throws(() => admitSubdivisionCage({ positions, faces: [[0, 1]] }), /face 0 needs at least three corners/);
    assert.throws(() => admitSubdivisionCage({ positions, faces: [[0, 1, 8]] }), /face 0 corner 2 must index a cage vertex/);
    assert.throws(() => admitSubdivisionCage({ positions, faces: [[0, 1, 0]] }), /face 0 repeats vertex 0/);
    assert.throws(() => admitSubdivisionCage({ positions, faces, creases: [{ from: 0, to: 0, sharpness: 1 }] }), /crease 0 must join two cage vertices/);
    assert.throws(() => admitSubdivisionCage({ positions, faces, creases: [{ from: 0, to: 1, sharpness: 11 }] }), /sharpness must be from 0 to 10/);
    assert.throws(() => admitSubdivisionCage({ positions, faces, creases: [{ from: 0, to: 1, sharpness: 1 }, { from: 1, to: 0, sharpness: 2 }] }), /crease 1 repeats edge 1-0/);
    assert.throws(() => admitSubdivisionCage({ positions, faces, creases: [{ from: 0, to: 7, sharpness: 1 }] }), /names no cage edge 0-7/);
  });
});
