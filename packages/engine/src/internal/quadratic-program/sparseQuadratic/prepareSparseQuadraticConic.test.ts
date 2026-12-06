import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IQuadraticEdge } from "../IQuadraticEdge";
import { prepareSparseQuadraticConic } from "./prepareSparseQuadraticConic";
import { SPARSE_QUADRATIC_EQUALITY } from "./SPARSE_QUADRATIC_EQUALITY";

describe("prepareSparseQuadraticConic", () => {
  // Rows: 0 upper only, 1 free, 2 both sides, 3 fixed.
  // Column 0 holds rows 0 and 2 (slots 0, 1); column 1 holds rows 1 and 3 (slots 2, 3).
  const active: Uint8Array = Uint8Array.of(1, 0, 3, SPARSE_QUADRATIC_EQUALITY);
  const edges: IQuadraticEdge[] = [{ row: 0, column: 1, value: 0 }];
  const conic = prepareSparseQuadraticConic(
    { rows: 4, columns: 2, start: [0, 2, 4], index: [0, 2, 1, 3], value: [] },
    2,
    edges,
    active,
    4,
    1,
  );

  test("puts the fixed row first and each finite side after it", () => {
    // Fixed row 3 takes slot 0; row 0 upper 1; row 2 upper 2 and lower 3.
    assert.deepEqual(Array.from(conic.data.originalRows), [3, 0, 2, 2]);
    assert.deepEqual(Array.from(conic.data.signs), [1, 1, 1, -1]);
  });

  test("maps each CSC slot to its conic rows, complementing lower sides", () => {
    // Column 0: slot 0 -> row 1; slot 1 -> rows 2 and 3. Column 1: slot 2 is free; slot 3 -> row 0.
    assert.deepEqual(Array.from(conic.data.columns), [0, 3, 4]);
    assert.deepEqual(Array.from(conic.data.rows), [1, 2, 3, 0]);
    assert.deepEqual(Array.from(conic.sources), [0, 1, ~1, 3]);
  });

  test("starts from unit scales and zero coefficients", () => {
    assert.equal(conic.active, active);
    assert.equal(conic.data.edges, edges);
    assert.deepEqual(
      {
        n: conic.data.n,
        m: conic.data.m,
        equalities: conic.data.equalities,
        c: conic.data.c,
        normq: conic.data.normq,
        normb: conic.data.normb,
      },
      { n: 2, m: 4, equalities: 1, c: 1, normq: 0, normb: 0 },
    );
    assert.deepEqual(Array.from(conic.data.d), [1, 1]);
    assert.deepEqual(Array.from(conic.data.e), [1, 1, 1, 1]);
    assert.deepEqual(Array.from(conic.data.values), [0, 0, 0, 0]);
    assert.deepEqual(Array.from(conic.data.b), [0, 0, 0, 0]);
    assert.equal(conic.numeric, undefined);
  });
});
