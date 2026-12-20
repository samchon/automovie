import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { buildSubdivisionTopology } from "./buildSubdivisionTopology";

// Cube cage over vertices 0..7, quads wound outward.
const CUBE_FACES: number[][] = [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]];
const offsets = (faces: number[][]): number[] => faces.reduce((list: number[], face: number[]): number[] => [...list, list.at(-1)! + face.length], [0]);

describe("buildSubdivisionTopology", () => {
  test("pairs every cube edge with two opposite corners and gives each corner a fan of three", () => {
    const topology = buildSubdivisionTopology(8, offsets(CUBE_FACES), CUBE_FACES.flat(), (): number => 0);
    // Edges appear in corner order, oriented as their first face traverses them.
    assert.deepEqual(topology.edgeVertices, [0, 2, 2, 3, 3, 1, 1, 0, 4, 5, 5, 7, 7, 6, 6, 4, 1, 5, 4, 0, 2, 6, 7, 3]);
    assert.equal(topology.edgeSharpness.length, 12);
    assert.ok(topology.edgeCorners.every((corner: number): boolean => corner !== -1));
    assert.deepEqual(topology.fanEdgeOffsets, [0, 3, 6, 9, 12, 15, 18, 21, 24]);
    assert.deepEqual(topology.fanCornerOffsets, [0, 3, 6, 9, 12, 15, 18, 21, 24]);
    assert.deepEqual(topology.cornerFaces, CUBE_FACES.flatMap((face: number[], f: number): number[] => face.map((): number => f)));
  });

  test("reads interior sharpness from the callback and makes boundary edges infinitely sharp", () => {
    const closed = buildSubdivisionTopology(8, offsets(CUBE_FACES), CUBE_FACES.flat(), (a: number, b: number): number => (a + b === 1 ? 2.5 : 0));
    assert.equal(closed.edgeSharpness[3], 2.5);
    const quad = buildSubdivisionTopology(4, [0, 4], [0, 1, 2, 3], (): number => 0);
    assert.deepEqual([quad.edgeSharpness, quad.edgeCorners], [[10, 10, 10, 10], [0, -1, 1, -1, 2, -1, 3, -1]]);
  });

  test("pairs an open strip only at its shared edge and lays out its corner and edge fans", () => {
    // Two quads [0, 1, 4, 3] and [1, 2, 5, 4] share edge 1-4; every other edge is boundary.
    const topology = buildSubdivisionTopology(6, [0, 4, 8], [0, 1, 4, 3, 1, 2, 5, 4], (): number => 0.5);
    assert.deepEqual(topology.edgeVertices, [0, 1, 1, 4, 4, 3, 3, 0, 1, 2, 2, 5, 5, 4]);
    assert.deepEqual(topology.edgeCorners, [0, -1, 1, 7, 2, -1, 3, -1, 4, -1, 5, -1, 6, -1]);
    assert.deepEqual(topology.edgeSharpness, [10, 0.5, 10, 10, 10, 10, 10]);
    assert.deepEqual(topology.cornerEdges, [0, 1, 2, 3, 4, 5, 6, 1]);
    assert.deepEqual(topology.cornerFaces, [0, 0, 0, 0, 1, 1, 1, 1]);
    assert.deepEqual(topology.fanCorners.slice(0, 3), [0, 4, 1]);
    assert.deepEqual(topology.fanCornerOffsets.slice(0, 3), [0, 1, 3]);
    assert.deepEqual(topology.fanEdges.slice(0, 5), [0, 3, 4, 1, 0]);
    assert.deepEqual(topology.fanEdgeOffsets.slice(0, 3), [0, 2, 5]);
  });

  test("refuses fins, flipped neighbours, unused vertices and pinched fans", () => {
    assert.throws(() => buildSubdivisionTopology(8, [0, 4, 8, 12], [0, 1, 2, 3, 1, 0, 4, 5, 0, 1, 6, 7], (): number => 0), /edge 0-1 belongs to more than two faces/);
    assert.throws(() => buildSubdivisionTopology(6, [0, 4, 8], [0, 1, 2, 3, 0, 1, 5, 4], (): number => 0), /faces 0 and 1 traverse edge 0-1 in the same direction/);
    assert.throws(() => buildSubdivisionTopology(5, [0, 4], [0, 1, 2, 3], (): number => 0), /vertex 4 belongs to no face/);
    // Two triangles meeting only at vertex 0.
    assert.throws(() => buildSubdivisionTopology(5, [0, 3, 6], [0, 1, 2, 0, 3, 4], (): number => 0), /vertex 0 joins more than one fan/);
  });
});
