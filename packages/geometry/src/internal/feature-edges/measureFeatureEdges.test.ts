import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMeasureFeatureEdges } from "@automovie/interface";
import { featureEdgeDistance } from "./featureEdgeDistance";
import { measureFeatureEdges } from "./measureFeatureEdges";

// An L prism of height 1: the square [0, 2]^2 without [1, 2]^2, side quads first, then caps.
function lPrism(): { positions: number[]; indices: number[] } {
  const profile: [number, number][] = [[0, 0], [1, 0], [2, 0], [2, 1], [1, 1], [1, 2], [0, 2], [0, 1]];
  const positions: number[] = [];
  const indices: number[] = [];
  const quad = (...corners: number[][]): void => {
    const base: number = positions.length / 3;
    positions.push(...corners.flat());
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  profile.forEach(([x0, y0]: [number, number], i: number): void => {
    const [x1, y1]: [number, number] = profile[(i + 1) % profile.length]!;
    quad([x0, y0, 0], [x1, y1, 0], [x1, y1, 1], [x0, y0, 1]);
  });
  for (const [x, y] of [[0, 0], [1, 0], [0, 1]] as [number, number][]) {
    quad([x, y, 1], [x + 1, y, 1], [x + 1, y + 1, 1], [x, y + 1, 1]);
    quad([x, y, 0], [x, y + 1, 0], [x + 1, y + 1, 0], [x + 1, y, 0]);
  }
  return { positions, indices };
}

describe("measureFeatureEdges", () => {
  test("finds the rims and vertical corners of an L prism, with only the reflex corner concave", () => {
    const measured: IAutoMovieMeasureFeatureEdges.IResult = measureFeatureEdges({ ...lPrism(), reach: 0.05, angle: 30 });
    const concave = measured.edges.filter((edge) => !edge.convex);
    // Eight rims at each end, five outer vertical corners and the reflex one at (1, 1).
    assert.deepEqual([measured.edges.length, concave.length], [22, 1]);
    assert.ok([concave[0]!.a, concave[0]!.b].every((p) => p.x === 1 && p.y === 1));
  });

  test("takes the edges that turn by more than the stated angle", () => {
    // Two faces meet along 0-1; the second one is turned up by 40 degrees.
    const turn: number = (40 * Math.PI) / 180;
    const roof = (angle: number): number => measureFeatureEdges({
      positions: [0, 0, 0, 0, 0, 1, -1, 0, 0, Math.cos(turn), Math.sin(turn), 0],
      indices: [0, 1, 2, 1, 0, 3], reach: 0.1, angle,
    }).edges.length;
    assert.deepEqual([10, 39, 41, 90].map(roof), [1, 1, 0, 0]);
  });

  test("ignores coplanar seams and lists only creases within reach of each triangle", () => {
    const measured: IAutoMovieMeasureFeatureEdges.IResult = measureFeatureEdges({ ...lPrism(), reach: 0.05, angle: 30 });
    // The straight seams at (1, 0) and (0, 1) along the sides are not creases.
    assert.ok(measured.edges.every((edge) => !(edge.a.x === 1 && edge.a.y === 0 && edge.b.x === 1 && edge.b.y === 0)));
    // Side 4 (from (1, 1) to (1, 2)) touches the reflex corner, so its triangles list it.
    const reflex: number = measured.edges.findIndex((edge) => !edge.convex);
    assert.ok(measured.triangles[8]!.includes(reflex) && measured.triangles[9]!.includes(reflex));
    assert.equal(measured.reach, 0.05);
  });

  test("reads typed buffers and folds two triangles across one concave edge", () => {
    // Triangles 0-1-2 (in z = 0) and 1-0-3 (in y = 0) share edge 0-1 and fold at a right angle into a concave crease.
    const measured: IAutoMovieMeasureFeatureEdges.IResult = measureFeatureEdges({
      positions: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1]),
      indices: new Uint16Array([0, 1, 2, 1, 0, 3]),
      reach: 0.1,
      angle: 30,
    });
    assert.deepStrictEqual(measured, {
      edges: [{ a: { x: 0, y: 0, z: 0 }, b: { x: 1, y: 0, z: 0 }, convex: false }],
      triangles: [[0], [0]],
      reach: 0.1,
    });
  });

  test("keeps the edge nearest to one corner of a triangle whatever number of edges lies nearer to another", () => {
    // Triangle 0 spans 10 m. A strip of 23 creases 0.1 m apart stands 1 m over
    // its first corner, and one roof ridge 2 m over the point (9, 0, 0).
    const positions: number[] = [0, 0, 0, 10, 0, 0, 0, 10, 0];
    const indices: number[] = [0, 1, 2];
    const strip = (stations: [number, number][]): void => {
      const base: number = positions.length / 3;
      for (const [x, z] of stations) positions.push(x, 0, z, x, 0.1, z);
      for (let i: number = 0; i + 1 < stations.length; ++i) {
        const k: number = base + 2 * i;
        indices.push(k, k + 2, k + 3, k, k + 3, k + 1);
      }
    };
    strip(Array.from({ length: 25 }, (_, i): [number, number] => [0.1 * i, i % 2 === 0 ? 1 : 1.05]));
    strip([[8.9, 2.1], [9, 2], [9.1, 2.1]]);
    const edges: IAutoMovieMeasureFeatureEdges.IResult = measureFeatureEdges({ positions, indices, reach: 5, angle: 30 });
    assert.equal(edges.edges.length, 24);
    const { convex, concave } = featureEdgeDistance({ edges, triangle: 0, point: { x: 9, y: 0, z: 0 } });
    assert.ok(Math.abs(Math.min(convex, concave) - 2) < 1e-12);
    // Every point of the triangle reads the least distance over all edges.
    const all: IAutoMovieMeasureFeatureEdges.IResult = { ...edges, triangles: [edges.edges.map((_, i) => i)] };
    for (let i: number = 0; i <= 10; ++i)
      for (let j: number = 0; i + j <= 10; ++j) {
        const point = { x: i, y: j, z: 0 };
        assert.deepEqual(featureEdgeDistance({ edges, triangle: 0, point }), featureEdgeDistance({ edges: all, triangle: 0, point }));
      }
  });

  test("refuses a nonpositive reach, an angle outside 0 to 180 degrees, incomplete triples and an index out of range", () => {
    assert.throws(() => measureFeatureEdges({ positions: [], indices: [], reach: 0, angle: 30 }), /reach must be above zero/);
    for (const angle of [0, 180])
      assert.throws(() => measureFeatureEdges({ positions: [], indices: [], reach: 1, angle }), /between 0 and 180 degrees/);
    assert.throws(() => measureFeatureEdges({ positions: [0, 0], indices: [], reach: 1, angle: 30 }), /complete triples/);
    assert.throws(() => measureFeatureEdges({ positions: [0, 0, 0], indices: [0, 0, 1], reach: 1, angle: 30 }), /triangle 0 has an index out of range/);
  });

  test("skips prepareSegmentTriangleDistance on triangles with no nearby feature edges", () => {
    // 100 flat coplanar triangles (0 creases!) far from any feature edge:
    // old code still called prepareSegmentTriangleDistance (with Math.sqrt for area + 3 edge lengths) on all 100 triangles.
    const positions: number[] = [];
    const indices: number[] = [];
    for (let j: number = 0; j <= 10; ++j)
      for (let i: number = 0; i <= 10; ++i)
        positions.push(i, j, 0);
    for (let j: number = 0; j < 10; ++j)
      for (let i: number = 0; i < 10; ++i) {
        const a: number = j * 11 + i;
        indices.push(a, a + 1, a + 12, a, a + 12, a + 11);
      }
    const origSqrt: (x: number) => number = Math.sqrt;
    let sqrtCalls: number = 0;
    Math.sqrt = (x: number): number => {
      ++sqrtCalls;
      return origSqrt(x);
    };
    let result: IAutoMovieMeasureFeatureEdges.IResult;
    try {
      result = measureFeatureEdges({ positions, indices, reach: 0.1, angle: 30 });
    } finally {
      Math.sqrt = origSqrt;
    }
    assert.equal(result.edges.length, 0);
    assert.equal(result.triangles.length, 200);
    // Only 200 face-normal hypotBinary64 calls (old code ran 200 + 200*1 = 400+ sqrt calls).
    assert.ok(sqrtCalls <= 205, `expected <= 205 sqrt calls with zero feature edges, got ${sqrtCalls}`);
  });
});
