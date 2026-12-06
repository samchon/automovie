import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IPieceTally } from "./IPieceTally";
import type { IMeshPieceEdge } from "./IMeshPieceEdge";
import { summarize } from "./summarize";

// Gathers a piece from triangles as vertex triples, with every vertex in one fan.
const tally = (triangles: number[][], fanless: boolean = false): IPieceTally => {
  const vertices: IPieceTally["vertices"] = new Map();
  const edges: Map<string, IMeshPieceEdge> = new Map();
  triangles.forEach((triangle: number[], ordinal: number): void => {
    for (let k: number = 0; k < 3; ++k) {
      const from: number = triangle[k]!;
      const to: number = triangle[(k + 1) % 3]!;
      if (!vertices.has(from)) vertices.set(from, { local: vertices.size, fan: 0 });
      const low: number = Math.min(from, to);
      const high: number = Math.max(from, to);
      const key: string = low + ":" + high;
      const edge: IMeshPieceEdge = edges.get(key) ?? { low, high, uses: [], forward: [] };
      edge.uses.push(ordinal);
      edge.forward.push(from === low);
      edges.set(key, edge);
    }
  });
  return { firstTriangle: 0, triangles: triangles.map((_: number[], at: number): number => at), vertices, edges: [...edges.values()], fanless };
};
// A grid of quads, each split along its rising diagonal; wrapping columns closes a ring, wrapping rows too a torus.
const grid = (columns: number, rows: number, wrapRows: boolean): number[][] => {
  const id = (i: number, j: number): number => (j % (wrapRows ? rows : rows + 1)) * columns + (i % columns);
  const triangles: number[][] = [];
  for (let j: number = 0; j < rows; ++j)
    for (let i: number = 0; i < columns; ++i)
      triangles.push([id(i, j), id(i + 1, j), id(i + 1, j + 1)], [id(i, j), id(i + 1, j + 1), id(i, j + 1)]);
  return triangles;
};

describe("summarize", () => {
  test("gives a lone triangle one boundary loop, Euler characteristic one and genus zero", () => {
    assert.deepEqual(summarize(tally([[0, 1, 2]])), {
      firstTriangle: 0, vertices: 3, edges: 3, faces: 1, boundaryLoops: 1, euler: 1,
      manifold: true, orientable: true, consistentlyWound: true, genus: 0,
    });
  });

  test("reads genus from V - E + F = 2 - 2g - b on an open cylinder and a closed torus", () => {
    const cylinder = summarize(tally(grid(3, 1, false)));
    assert.deepEqual([cylinder.vertices, cylinder.edges, cylinder.faces, cylinder.boundaryLoops, cylinder.euler, cylinder.genus], [6, 12, 6, 2, 0, 0]);
    const torus = summarize(tally(grid(3, 3, true)));
    assert.deepEqual([torus.vertices, torus.edges, torus.faces, torus.boundaryLoops, torus.euler, torus.genus], [9, 27, 18, 0, 0, 1]);
  });

  test("withholds orientability and genus from a nonmanifold piece", () => {
    const fin = summarize(tally([[0, 1, 2], [1, 0, 3], [0, 1, 4]]));
    assert.deepEqual([fin.manifold, fin.orientable, fin.genus], [false, null, null]);
    const pinched = summarize(tally([[0, 1, 2]], true));
    assert.deepEqual([pinched.manifold, pinched.orientable, pinched.genus], [false, null, null]);
  });

  test("reports a flipped neighbour as inconsistently wound yet orientable", () => {
    const flipped = summarize(tally([[0, 1, 2], [0, 1, 3]]));
    assert.deepEqual([flipped.consistentlyWound, flipped.orientable, flipped.boundaryLoops], [false, true, 1]);
  });
});
