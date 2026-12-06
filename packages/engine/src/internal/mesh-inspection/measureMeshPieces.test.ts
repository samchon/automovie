import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measureMeshPieces } from "./measureMeshPieces";

const CUBE_INDICES: number[] = [
  0, 2, 3, 0, 3, 1, 4, 5, 7, 4, 7, 6, 0, 1, 5, 0, 5, 4,
  2, 6, 7, 2, 7, 3, 0, 4, 6, 0, 6, 2, 1, 3, 7, 1, 7, 5,
];
const CUBE: number[] = Array.from({ length: 24 }, (_: unknown, at: number): number => (Math.floor(at / 3) >> at % 3) & 1);
const mesh = (positions: number[], indices: number[] | null) => ({ positions, normals: null, uvs: null, indices, skin: null });

describe("measureMeshPieces", () => {
  test("summarizes a closed cube as one orientable genus-zero piece with no boundary", () => {
    assert.deepEqual(measureMeshPieces(mesh(CUBE, CUBE_INDICES), true), [{
      firstTriangle: 0, vertices: 8, edges: 18, faces: 12, boundaryLoops: 0, euler: 2,
      manifold: true, orientable: true, consistentlyWound: true, genus: 0, boundaryCycles: [],
    }]);
  });

  test("joins triangles through shared edges only, so a bowtie is two pieces", () => {
    const bowtie = measureMeshPieces(mesh([0, 0, 0, 1, 0, 0, 0, 1, 0, -1, 0, 0, 0, -1, 0], [0, 1, 2, 0, 3, 4]));
    assert.deepEqual(bowtie.map((piece) => [piece.firstTriangle, piece.vertices, piece.boundaryLoops]), [[0, 3, 1], [1, 3, 1]]);
  });

  test("welds a nonindexed square into one piece and names its boundary by source corners", () => {
    // Raw vertices A B C A C D: the second copies of A and C weld to the first.
    const [piece] = measureMeshPieces(mesh([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0, 1, 1, 0, 0, 1, 0], null), true);
    assert.deepEqual([piece!.vertices, piece!.edges, piece!.boundaryCycles], [4, 5, [[0, 1, 4, 5]]]);
  });

  test("withholds boundary cycles from an inconsistently wound piece", () => {
    const flipped: number[] = [0, 3, 2, ...CUBE_INDICES.slice(3)];
    const [piece] = measureMeshPieces(mesh(CUBE, flipped), true);
    assert.deepEqual([piece!.consistentlyWound, piece!.orientable, piece!.boundaryCycles], [false, true, null]);
  });
});
