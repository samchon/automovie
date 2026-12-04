import type { IAutoMovieMesh, IAutoMovieMeshPiece } from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";
import { AutoMovieEngineGeometry } from "../index";

function grid(
  columns: number,
  rows: number,
  holes: readonly number[] = [],
): IAutoMovieMesh {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let row: number = 0; row < rows; ++row)
    for (let column: number = 0; column < columns; ++column)
      positions.push(column, row, 0);
  for (let row: number = 0; row + 1 < rows; ++row)
    for (let column: number = 0; column + 1 < columns; ++column) {
      if (holes.includes(row * (columns - 1) + column)) continue;
      const first: number = row * columns + column;
      const next: number = first + columns;
      indices.push(first, next, first + 1, first + 1, next, next + 1);
    }
  return { positions, indices, normals: null, uvs: null, skin: null };
}

export const checks = [
  [
    "emits one directed source rim only when requested",
    (): void => {
      const mesh: IAutoMovieMesh = grid(3, 2);
      const ordinary: IAutoMovieMeshPiece[] =
        AutoMovieEngineGeometry.measureMeshPieces(mesh);
      const withCycles: IAutoMovieMeshPiece[] =
        AutoMovieEngineGeometry.measureMeshPieces(mesh, true);
    
      assert.equal(ordinary.length, 1);
      assert.equal(Object.hasOwn(ordinary[0]!, "boundaryCycles"), false);
      assert.equal(withCycles[0]!.boundaryLoops, 1);
      assert.deepEqual(withCycles[0]!.boundaryCycles, [[0, 3, 4, 5, 2, 1]]);
    },
  ],
  [
    "orients two hole rims opposite the outer boundary",
    (): void => {
      const mesh: IAutoMovieMesh = grid(6, 4, [6, 8]);
      const pieces: IAutoMovieMeshPiece[] =
        AutoMovieEngineGeometry.measureMeshPieces(mesh, true);
    
      assert.equal(pieces.length, 1);
      assert.equal(pieces[0]!.boundaryLoops, 3);
      assert.deepEqual(pieces[0]!.boundaryCycles, [
        [0, 6, 12, 18, 19, 20, 21, 22, 23, 17, 11, 5, 4, 3, 2, 1],
        [7, 8, 14, 13],
        [9, 10, 16, 15],
      ]);
    },
  ],
  [
    "counts the rim but refuses a directed cycle for a flipped face",
    (): void => {
      const mesh: IAutoMovieMesh = grid(3, 2);
      const indices: number[] = mesh.indices!;
      [indices[0], indices[1]] = [indices[1]!, indices[0]!];
    
      const [piece]: IAutoMovieMeshPiece[] =
        AutoMovieEngineGeometry.measureMeshPieces(mesh, true);
      assert.equal(piece!.boundaryLoops, 1);
      assert.equal(piece!.consistentlyWound, false);
      assert.equal(piece!.boundaryCycles, null);
    },
  ],
  [
    "keeps coincident rims distinct when material vertex identities differ",
    (): void => {
      const face: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0];
      const vertices: number[] = [0, 1, 2, 3, 4, 5];
      const mesh: IAutoMovieMesh = {
        positions: [...face, ...face],
        indices: vertices,
        normals: null,
        uvs: null,
        skin: null,
        physicalVertices: {
          sources: vertices.map((id: number) => ({ domain: "fabric", id })),
          vertices,
        },
      };
    
      const pieces: IAutoMovieMeshPiece[] =
        AutoMovieEngineGeometry.measureMeshPieces(mesh, true);
      assert.deepEqual(
        pieces.map((piece: IAutoMovieMeshPiece) => piece.boundaryCycles),
        [[[0, 1, 2]], [[3, 4, 5]]],
      );
    },
  ],
] as const;
