import type { IAutoMovieRealizeConvexSupportLoft } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieSupportLoftCurve64 } from "./IAutoMovieSupportLoftPlan64";
import type { IAutoMovieSupportLoftPlan64 } from "./IAutoMovieSupportLoftPlan64";
import { emitSupportLoft64 } from "./emitSupportLoft64";

/** One constant boundary curve at a fixed XZ corner. */
function corner(pair: [number, number], determinant: number, x: number, z: number): IAutoMovieSupportLoftCurve64 {
  return { pair, determinant, x: [x, x, x, x], z: [z, z, z, z] };
}

/** The hand-written plan of the 3 × 2 m box section from Y = 1 to 4 m. */
function plan(): IAutoMovieSupportLoftPlan64 {
  return {
    normals: [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ],
    spans: [
      {
        field: {
          interval: { lowerY: 1, upperY: 4 },
          offsets: [
            [2, 2, 2, 2],
            [1, 1, 1, 1],
            [1, 1, 1, 1],
            [1, 1, 1, 1],
          ],
        },
        curves: new Map([
          ["0:1", corner([0, 1], 1, 2, 1)],
          ["1:2", corner([1, 2], 1, -1, 1)],
          ["2:3", corner([2, 3], 1, -1, -1)],
          ["0:3", corner([0, 3], -1, 2, -1)],
        ]),
        stations: [
          { phase: 0, triples: [] },
          { phase: 1, triples: [] },
        ],
        continuities: [],
        intervals: [{ before: 0, after: 1, pairs: ["0:1", "1:2", "2:3", "0:3"], faces: [1, 2, 3, 0], segments: 1 }],
      },
    ],
    events: 0,
    tolerance: 1e-6,
  };
}

describe("emitSupportLoft64", () => {
  test("emits each face as a two-triangle quad with its own outward normal", () => {
    const result: IAutoMovieRealizeConvexSupportLoft.IResult = emitSupportLoft64(plan(), "box", 16);
    assert.equal(result.mesh.positions.length / 3, 16);
    assert.equal(result.mesh.indices!.length / 3, 8);
    assert.equal(result.mesh.physicalVertices!.sources.length, 8);
    // The first face is plane 1, z = 1: a constant offset leaves dh/dY = 0.
    result.mesh.normals!.slice(0, 3).forEach((value: number, k: number): void =>
      assert.equal(Math.abs(value - [0, 0, 1][k]!), 0),
    );
    assert.deepEqual(result.mesh.positions.slice(0, 6), [2, 1, 1, -1, 1, 1]);
  });

  test("shares one physical vertex per corner and row across adjacent faces", () => {
    const result: IAutoMovieRealizeConvexSupportLoft.IResult = emitSupportLoft64(plan(), "box", 16);
    const ids: number[] = result.mesh.physicalVertices!.vertices as number[];
    // Face 0 ends at corner 1:2 where face 1 starts, on the same row.
    assert.equal(ids[1], ids[4]);
    assert.equal(result.maximumBoundaryDefectMeters, 0);
    assert.equal(result.omittedCollapsedTriangles, 0);
  });

  test("records four boundary polylines and the two section rings", () => {
    const result: IAutoMovieRealizeConvexSupportLoft.IResult = emitSupportLoft64(plan(), "box", 16);
    assert.deepEqual(
      result.construction.map((line): string => line.id),
      ["boundary.0.0.0", "boundary.0.0.1", "boundary.0.0.2", "boundary.0.0.3", "section.0.0.0", "section.0.0.1"],
    );
    assert.deepEqual(result.construction[0]!.points, [
      [2, 1, 1],
      [2, 4, 1],
    ]);
  });

  test("refuses a vertex budget the interval cannot meet before emitting it", () => {
    assert.throws(() => emitSupportLoft64(plan(), "box", 15), /support-vertex-budget-exhausted/);
  });
});
