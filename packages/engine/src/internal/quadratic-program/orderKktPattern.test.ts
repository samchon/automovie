import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IQuadraticData } from "./IQuadraticData";
import type { IQuadraticEdge } from "./IQuadraticEdge";
import { orderKktPattern } from "./orderKktPattern";

/** A program carrying only the sparsity read by the ordering. */
const pattern = (
  n: number,
  m: number,
  columns: number[],
  rows: number[],
  edges?: IQuadraticEdge[],
): IQuadraticData =>
  ({
    n,
    m,
    columns: Int32Array.from(columns),
    rows: Int32Array.from(rows),
    edges,
  }) as IQuadraticData;

describe("orderKktPattern", () => {
  test("eliminates by minimum live degree, then ordinal", () => {
    // Vertices 0, 1 are columns and 2, 3 rows: edges 0-2, 0-3, 1-3.
    // Degrees 2, 1, 1, 2 pick 1; then 3 drops to 1 beside 2, and 2 wins by ordinal;
    // 0 then has degree 1 and goes before 3.
    assert.deepEqual(Array.from(orderKktPattern(pattern(2, 2, [0, 2, 3], [0, 1, 1]))), [1, 2, 0, 3]);
  });

  test("counts a repeated row entry of one column once", () => {
    // Column 0 lists row 0 twice; with one edge 0-2 its degree ties row 2's at 1.
    assert.deepEqual(Array.from(orderKktPattern(pattern(2, 1, [0, 2, 2], [0, 0]))), [1, 0, 2]);
  });

  test("joins off-diagonal Hessian entries to the graph", () => {
    // Without the edge, isolated 1 would go first; with 0-1 both have degree 1.
    assert.deepEqual(
      Array.from(orderKktPattern(pattern(3, 0, [0, 0, 0, 0], [], [{ row: 0, column: 1, value: 5 }]))),
      [2, 0, 1],
    );
  });
});
