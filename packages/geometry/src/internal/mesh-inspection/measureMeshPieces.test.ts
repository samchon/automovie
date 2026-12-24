import * as AutoMovieGeometryMeshInspectionOperations from "../../operations/AutoMovieGeometryMeshInspectionOperations";
import { measureMeshPieces } from "./measureMeshPieces";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

const CUBE_INDICES: number[] = [
  0, 2, 3, 0, 3, 1, 4, 5, 7, 4, 7, 6, 0, 1, 5, 0, 5, 4,
  2, 6, 7, 2, 7, 3, 0, 4, 6, 0, 6, 2, 1, 3, 7, 1, 7, 5,
];
const CUBE: number[] = Array.from({ length: 24 }, (_: unknown, at: number): number => (Math.floor(at / 3) >> at % 3) & 1);
const mesh = (positions: number[], indices: number[] | null) => ({ positions, normals: null, uvs: null, indices, skin: null });

/*
 * A planar grid of unit quads in row order; each listed hole index skips one
 * quad.
 */
function grid(columns: number, rows: number, holes: readonly number[] = []) {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let row: number = 0; row < rows; ++row)
    for (let column: number = 0; column < columns; ++column) positions.push(column, row, 0);
  for (let row: number = 0; row + 1 < rows; ++row)
    for (let column: number = 0; column + 1 < columns; ++column) {
      if (holes.includes(row * (columns - 1) + column)) continue;
      const first: number = row * columns + column;
      const next: number = first + columns;
      indices.push(first, next, first + 1, first + 1, next, next + 1);
    }
  return mesh(positions, indices);
}

describe("measureMeshPieces", () => {
  test("measures exact seams independently of the weld distance and physical labels", () => {
    const quad = mesh([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0, 1, 1, 0, 0, 1, 0], null);
    const vertices: number[] = [0, 1, 2, 3, 4, 5];
    const labelled = {
      ...quad,
      physicalVertices: { sources: vertices.map((id) => ({ domain: "sheet", id })), vertices },
    };
    assert.equal(AutoMovieGeometryMeshInspectionOperations.measureMeshPieces(labelled).length, 2);
    const joined = AutoMovieGeometryMeshInspectionOperations.measureMeshPieces(labelled, true, "exact-position");
    assert.equal(joined.length, 1);
    assert.deepEqual(joined[0]!.boundaryCycles, [[0, 1, 4, 5]]);
    // A tenth of the 1e-12 m that a mesh reaching one metre welds.
    quad.positions[9] = 1e-13;
    assert.equal(AutoMovieGeometryMeshInspectionOperations.measureMeshPieces(quad).length, 1);
    assert.equal(AutoMovieGeometryMeshInspectionOperations.measureMeshPieces(quad, false, "exact-position").length, 2);
    assert.equal(AutoMovieGeometryMeshInspectionOperations.measureMeshPieces(labelled).length, 2);
  });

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

  test("emits one directed source rim only when requested", () => {
    const ordinary = measureMeshPieces(grid(3, 2));
    assert.equal(ordinary.length, 1);
    assert.equal(Object.hasOwn(ordinary[0]!, "boundaryCycles"), false);
    const [piece] = measureMeshPieces(grid(3, 2), true);
    assert.deepEqual([piece!.boundaryLoops, piece!.boundaryCycles], [1, [[0, 3, 4, 5, 2, 1]]]);
  });

  test("orients two hole rims opposite the outer boundary", () => {
    const pieces = measureMeshPieces(grid(6, 4, [6, 8]), true);
    assert.equal(pieces.length, 1);
    assert.equal(pieces[0]!.boundaryLoops, 3);
    assert.deepEqual(pieces[0]!.boundaryCycles, [
      [0, 6, 12, 18, 19, 20, 21, 22, 23, 17, 11, 5, 4, 3, 2, 1],
      [7, 8, 14, 13],
      [9, 10, 16, 15],
    ]);
  });

  test("keeps coincident rims distinct when material vertex identities differ", () => {
    const face: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0];
    const vertices: number[] = [0, 1, 2, 3, 4, 5];
    const pieces = measureMeshPieces({
      ...mesh([...face, ...face], vertices),
      physicalVertices: {
        sources: vertices.map((id: number) => ({ domain: "fabric", id })),
        vertices,
      },
    }, true);
    assert.deepEqual(pieces.map((piece) => piece.boundaryCycles), [[[0, 1, 2]], [[3, 4, 5]]]);
  });

  test("counts a flipped face's rim but refuses it a directed cycle", () => {
    const flipped = grid(3, 2);
    [flipped.indices![0], flipped.indices![1]] = [flipped.indices![1]!, flipped.indices![0]!];
    const [piece] = measureMeshPieces(flipped, true);
    assert.deepEqual([piece!.boundaryLoops, piece!.consistentlyWound, piece!.boundaryCycles], [1, false, null]);
  });

  test("withholds boundary cycles from an inconsistently wound piece", () => {
    const flipped: number[] = [0, 3, 2, ...CUBE_INDICES.slice(3)];
    const [piece] = measureMeshPieces(mesh(CUBE, flipped), true);
    assert.deepEqual([piece!.consistentlyWound, piece!.orientable, piece!.boundaryCycles], [false, true, null]);
  });

  test("reads genus and sides from the edges of a tube, a torus and a Moebius band", () => {
    /** Five quads round, joined end to end, and turned over at the join when twisted. */
    const band = (rows: number, closed: boolean, twisted: boolean) => {
      const at = (column: number, row: number): number =>
        5 * (twisted && column === 5 ? rows - 1 - row : row % rows) + (column % 5);
      const indices: number[] = [];
      for (let row: number = 0; row < (closed ? rows : rows - 1); ++row)
        for (let column: number = 0; column < 5; ++column) {
          const [a, b, c, d] = [at(column, row), at(column + 1, row), at(column, row + 1), at(column + 1, row + 1)];
          indices.push(a, c, b, b, c, d);
        }
      // No three points of this curve lie on one line.
      return mesh(Array.from({ length: 5 * rows }, (_: unknown, i: number) => [i, i * i, i * i * i]).flat(), indices);
    };
    const read = (rows: number, closed: boolean, twisted: boolean) => {
      const [piece] = measureMeshPieces(band(rows, closed, twisted));
      return [piece!.euler, piece!.boundaryLoops, piece!.orientable, piece!.genus];
    };
    assert.deepEqual(read(2, false, false), [0, 2, true, 0]);
    assert.deepEqual(read(5, true, false), [0, 0, true, 1]);
    assert.deepEqual(read(2, false, true), [0, 1, false, null]);
  });

  test("gives no sides and no genus to triangles that meet three at an edge", () => {
    const [piece] = measureMeshPieces(mesh([0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 1, 0, -1, -1, 0], [0, 1, 2, 0, 1, 3, 0, 1, 4]));
    assert.deepEqual([piece!.edges, piece!.manifold, piece!.orientable, piece!.genus], [7, false, null, null]);
  });

  test("summarizes a 20,000-triangle planar sheet as one orientable genus-zero piece", () => {
    const pieces = measureMeshPieces(grid(101, 101));
    assert.equal(pieces.length, 1);
    const [piece] = pieces;
    assert.equal(piece!.vertices, 10_201);
    assert.equal(piece!.faces, 20_000);
    assert.equal(piece!.edges, 30_200);
    assert.equal(piece!.boundaryLoops, 1);
    assert.equal(piece!.manifold, true);
    assert.equal(piece!.orientable, true);
    assert.equal(piece!.consistentlyWound, true);
    assert.equal(piece!.genus, 0);
  });
});
