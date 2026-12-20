import assert from "node:assert/strict";
import type { IAutoMovieSubdivisionStencilTable } from "@automovie/interface";
import { nclose } from "@automovie/config";
import { describe, test } from "vitest";

import { evaluateSubdivisionStencilTable } from "./evaluateSubdivisionStencilTable";

function table(
  input: Partial<IAutoMovieSubdivisionStencilTable> = {},
): IAutoMovieSubdivisionStencilTable {
  return {
    cageVertexCount: 4,
    refinedVertexCount: 4,
    levels: 1,
    projectToLimit: false,
    quads: Int32Array.from([0, 1, 2, 3]),
    triangles: Int32Array.from([0, 1, 2, 0, 2, 3]),
    offsets: Int32Array.from([0, 1, 2, 3, 4]),
    indices: Int32Array.from([0, 1, 2, 3]),
    weights: Float64Array.from([1, 1, 1, 1]),
    semanticLoops: {},
    uvs: null,
    uvFaces: null,
    ...input,
  };
}

const SQUARE: number[] = [
  0, 0, 0,
  1, 0, 0,
  1, 1, 0,
  0, 1, 0,
];

function nearActual(
  actual: ArrayLike<number>,
  expected: ArrayLike<number>,
  tolerance: number,
  what: string,
): void {
  assert.equal(actual.length, expected.length, what);
  for (let i: number = 0; i < actual.length; ++i)
    assert.ok(
      nclose(actual[i]!, expected[i]!, tolerance),
      `${what}[${i}]: ${actual[i]} vs ${expected[i]}`,
    );
}

describe("evaluateSubdivisionStencilTable", () => {
  test("multiplies each CSR row and keeps positions and normals equivariant under translation", () => {
    const tableWithWeights: IAutoMovieSubdivisionStencilTable = table({
      offsets: Int32Array.from([0, 2, 4, 6, 8]),
      indices: Int32Array.from([0, 1, 1, 2, 2, 3, 3, 0]),
      weights: Float64Array.from([0.25, 0.75, 0.5, 0.5, 0.75, 0.25, 0.5, 0.5]),
    });
    const expected: number[] = [
      0.75, 0, 0,
      1, 0.5, 0,
      0.75, 1, 0,
      0, 0.5, 0,
    ];
    const positions: Float64Array = new Float64Array(12).fill(99);
    const normals: Float64Array = new Float64Array(12).fill(99);
    evaluateSubdivisionStencilTable(tableWithWeights, SQUARE, positions, normals);
    nearActual(positions, expected, 1e-15, "weighted positions");
    for (let i: number = 0; i < normals.length; i += 3) {
      assert.ok(nclose(normals[i]!, 0, 1e-15), `normal x ${normals[i]}`);
      assert.ok(nclose(normals[i + 1]!, 0, 1e-15), `normal y ${normals[i + 1]}`);
      assert.ok(nclose(normals[i + 2]!, 1, 1e-15), `normal z ${normals[i + 2]}`);
    }

    const move = [2, -3, 4.5] as const;
    const moved: number[] = SQUARE.map(
      (value: number, i: number): number => value + move[i % 3]!,
    );
    evaluateSubdivisionStencilTable(tableWithWeights, moved, positions, normals);
    for (let i: number = 0; i < expected.length; ++i)
      assert.ok(
        nclose(positions[i]!, expected[i]! + move[i % 3]!, 1e-15),
        `translated position ${i}`,
      );
    for (let i: number = 0; i < normals.length; i += 3) {
      assert.ok(nclose(normals[i]!, 0, 1e-15), `translated normal x ${i}`);
      assert.ok(nclose(normals[i + 1]!, 0, 1e-15), `translated normal y ${i}`);
      assert.ok(nclose(normals[i + 2]!, 1, 1e-15), `translated normal z ${i}`);
    }
  });

  test("refuses wrong buffer lengths and non-finite cage positions", () => {
    const identity: IAutoMovieSubdivisionStencilTable = table();
    const positions: Float64Array = new Float64Array(12);
    assert.throws(
      () => evaluateSubdivisionStencilTable(identity, new Array(11).fill(0), positions),
      /cage positions need 12 numbers, not 11/,
    );
    assert.throws(
      () => evaluateSubdivisionStencilTable(identity, SQUARE, new Float64Array(11)),
      /positions need 12 numbers, not 11/,
    );
    assert.throws(
      () =>
        evaluateSubdivisionStencilTable(
          identity,
          SQUARE,
          positions,
          new Float64Array(11),
        ),
      /normals need 12 numbers, not 11/,
    );
    for (const bad of [NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      const positionsWithBad: number[] = [...SQUARE];
      positionsWithBad[5] = bad;
      assert.throws(
        () => evaluateSubdivisionStencilTable(identity, positionsWithBad, positions),
        /cage positions must be finite/,
      );
    }
  });

  test("refuses a computed NaN coordinate and an overflowing normal", () => {
    const nanRow: IAutoMovieSubdivisionStencilTable = table({
      offsets: Int32Array.from([0, 1, 2, 3, 4]),
      indices: Int32Array.from([0, 1, 2, 3]),
      weights: Float64Array.from([NaN, 1, 1, 1]),
    });
    assert.throws(
      () =>
        evaluateSubdivisionStencilTable(
          nanRow,
          SQUARE,
          new Float64Array(12),
        ),
      /subdivision stencil evaluation must remain finite/,
    );

    const huge: number[] = SQUARE.map(
      (value: number): number => value * 1e200,
    );
    assert.throws(
      () =>
        evaluateSubdivisionStencilTable(
          table(),
          huge,
          new Float64Array(12),
          new Float64Array(12),
        ),
      /subdivision normal must remain finite/,
    );
  });
});
