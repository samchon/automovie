import { AutoMovieEngineGeometry as Geometry } from "@automovie/engine";
import type { IAutoMovieSubdivisionRing } from "@automovie/interface";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit.ts";

describe("subdivision masks and edge sharpness", () => {
  test("uses smooth, crease, corner and fractional masks", () => {
    for (const [sharp, faces, vertex, edges, weights] of [
      [[0, 0, 0, 0], 4, 0.5, [1 / 16, 1 / 16, 1 / 16, 1 / 16], [1 / 16, 1 / 16, 1 / 16, 1 / 16]],
      [[3, 0, 0, 0], 4, 0.5, [1 / 16, 1 / 16, 1 / 16, 1 / 16], [1 / 16, 1 / 16, 1 / 16, 1 / 16]],
      [[2, 0, 2, 0], 4, 0.75, [0.125, 0, 0.125, 0], [0, 0, 0, 0]],
      [[10, 0, 10], 2, 0.75, [0.125, 0, 0.125], [0, 0]],
      [[10, 10, 10], 2, 1, [0, 0, 0], [0, 0]],
      [[0.5, 0, 0.5, 0], 4, 0.625, [0.09375, 0.03125, 0.09375, 0.03125], [0.03125, 0.03125, 0.03125, 0.03125]],
    ] satisfies [number[], number, number, number[], number[]][])
      assert.deepEqual(Geometry.subdivisionVertexMask(sharp, faces), { vertex, edges, faces: weights });
    assert.deepEqual([0, 0.5, 2.5, 10, 12].map(Geometry.decaySubdivisionSharpness), [0, 0, 1.5, 10, 10]);
    assert.deepEqual([0, 0.25, 1, 3].map(Geometry.subdivisionEdgeSmoothness), [1, 0.75, 0, 0]);
  });

  test("refines an open square and gives the same independently derived sparse coefficients", () => {
    const square = Geometry.admitSubdivisionCage({
      positions: [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], faces: [[0, 1, 2, 3]],
    });
    const next = Geometry.refineSubdivisionPoints(square.topology, square.positions);
    assert.deepEqual(next.points.slice(0, 3), [0.125, 0.125, 0]);
    assert.deepEqual(next.points.slice(12, 15), [0.5, 0, 0]);
    assert.deepEqual(next.points.slice(24, 27), [0.5, 0.5, 0]);
    const rows = Geometry.refineSubdivisionStencils(square.topology,
      Array.from({ length: 4 }, (_, index) => new Map([[index, 1]])));
    assert.deepEqual(rows[0], new Map([[0, 0.75], [1, 0.125], [3, 0.125]]));
    assert.deepEqual(rows[4], new Map([[0, 0.5], [1, 0.5]]));
    assert.deepEqual(rows[8], new Map([[0, 0.25], [1, 0.25], [2, 0.25], [3, 0.25]]));
  });

  test("uses the smooth interior mask on a lifted central grid point", () => {
    const grid = openGrid(1);
    const observed = Geometry.refineSubdivisionPoints(grid.topology, grid.positions).points;
    assert.equal(observed[3 * 4 + 2], 0.5625);
    const heights = grid.topology.edgeSharpness.flatMap((_, index) =>
      grid.topology.edgeVertices.slice(2 * index, 2 * index + 2).includes(4)
        ? [observed[3 * (9 + index) + 2]]
        : [],
    );
    assert.deepEqual(heights, [0.375, 0.375, 0.375, 0.375]);
  });
});

describe("subdivision bending and limit samples", () => {
  test("annihilates affine bending fields and rejects a degenerate metric", () => {
    const grid = openGrid();
    const rows = Geometry.subdivisionBendingRows(grid);
    let squared = 0;
    for (const row of rows) {
      let sum = 0;
      for (const value of row.values()) {
        sum += value;
        squared += value ** 2;
      }
      assert.ok(Math.abs(sum) <= 1e-12);
    }
    assert.ok(Math.abs(squared - 9) <= 1e-12);
    for (const axis of [0, 1]) {
      let residual = 0;
      for (const [index, weight] of rows[4]!) residual += weight * grid.positions[3 * index + axis]!;
      assert.ok(Math.abs(residual) <= 1e-12);
    }
    const collapsed = grid.positions.slice();
    collapsed.splice(3, 3, 0, 0, 0);
    assert.throws(() => Geometry.subdivisionBendingRows({ ...grid, positions: collapsed }), /degenerate triangle/);
  });

  test("steps a smooth or creased ring and finds its planar limiting tangents", () => {
    const ring: IAutoMovieSubdivisionRing = {
      centre: [0, 0, 1],
      edges: [1, 0, 0, 0, 1, 0, -1, 0, 0, 0, -1, 0],
      diagonals: [1, 1, 0, -1, 1, 0, -1, -1, 0, 1, -1, 0],
      sharpness: [0, 0, 0, 0],
    };
    const smooth = Geometry.stepSubdivisionRing(ring);
    assert.deepEqual(smooth.diagonals.slice(0, 3), [0.5, 0.5, 0.25]);
    assert.deepEqual(smooth.edges.slice(0, 3), [0.5, 0, 0.375]);
    assert.deepEqual(smooth.centre, [0, 0, 0.5625]);
    const creased = Geometry.stepSubdivisionRing({ ...ring, sharpness: [2, 0, 2, 0] });
    assert.deepEqual(creased.sharpness, [1, 0, 1, 0]);
    assert.deepEqual(creased.edges.slice(0, 3), [0.5, 0, 0.5]);
    assert.deepEqual(creased.centre, [0, 0, 0.75]);
    const basis = Geometry.subdivisionRingEigenbasis(ring);
    assert.ok(Math.hypot(basis.limit[0]!, basis.limit[1]!, basis.limit[2]! - 4 / 9) <= 1e-12);
    const [first, second] = basis.tangents;
    assert.ok(Math.abs(first![2]!) <= 1e-9 && Math.abs(second![2]!) <= 1e-9);
    assert.ok(Math.abs(first![0]! * second![1]! - first![1]! * second![0]!) > 1e-9);
  });
});

function openGrid(height: number = 0) {
  return Geometry.admitSubdivisionCage({
    positions: Array.from({ length: 9 }, (_, i) => [i % 3, Math.floor(i / 3), i === 4 ? height : 0]).flat(),
    faces: [[0, 1, 4, 3], [1, 2, 5, 4], [3, 4, 7, 6], [4, 5, 8, 7]],
  });
}
