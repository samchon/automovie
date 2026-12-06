import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IQuadraticData } from "./IQuadraticData";
import { equilibrateQuadraticCoefficients } from "./equilibrateQuadraticCoefficients";

/** One variable and at most one row, unit scales and unit cost. */
const program = (p: number, q: number, row?: { value: number; b: number }): IQuadraticData => ({
  n: 1,
  m: row === undefined ? 0 : 1,
  equalities: 0,
  p: Float64Array.of(p),
  q: Float64Array.of(q),
  b: row === undefined ? new Float64Array(0) : Float64Array.of(row.b),
  columns: Int32Array.of(0, row === undefined ? 0 : 1),
  rows: row === undefined ? new Int32Array(0) : Int32Array.of(0),
  values: row === undefined ? new Float64Array(0) : Float64Array.of(row.value),
  originalRows: row === undefined ? new Int32Array(0) : Int32Array.of(0),
  signs: row === undefined ? new Float64Array(0) : Float64Array.of(1),
  d: Float64Array.of(1),
  e: row === undefined ? new Float64Array(0) : Float64Array.of(1),
  c: 1,
  normq: 0,
  normb: 0,
});

describe("equilibrateQuadraticCoefficients", () => {
  test("scales a column to a unit Hessian diagonal", () => {
    // 1 / sqrt 4 = 1/2 once; the next rounds find unit norms.
    const data: IQuadraticData = equilibrateQuadraticCoefficients(program(4, 0));
    assert.deepEqual(Array.from(data.p), [1]);
    assert.deepEqual(Array.from(data.d), [0.5]);
    assert.equal(data.c, 1);
  });

  test("scales a row and records its rounds for replay", () => {
    // |A| = 4 gives column and row scales 1/2: A becomes 1 and b = 8 becomes 4.
    const rowScales: Float64Array[] = [];
    const data: IQuadraticData = equilibrateQuadraticCoefficients(program(0, 0, { value: 4, b: 8 }), rowScales);
    assert.deepEqual(Array.from(data.values), [1]);
    assert.deepEqual(Array.from(data.b), [4]);
    assert.deepEqual(Array.from(data.e), [0.5]);
    assert.equal(rowScales.length, 10);
    assert.deepEqual(Array.from(rowScales[0]!), [0.5]);
    assert.deepEqual(Array.from(rowScales[9]!), [1]);
  });

  test("clamps the accumulated column scale to 1e-4", () => {
    // 1 / sqrt 1e12 = 1e-6 is clamped to 1e-4, and later rounds stay at the bound.
    const data: IQuadraticData = equilibrateQuadraticCoefficients(program(1e12, 0));
    assert.equal(data.d[0], 1e-4);
    assert.ok(Math.abs(data.p[0]! / 1e4 - 1) <= 1e-12, `${data.p[0]}`);
  });

  test("leaves the caller's program unchanged", () => {
    const source: IQuadraticData = program(0, 0, { value: 4, b: 8 });
    equilibrateQuadraticCoefficients(source);
    assert.deepEqual(Array.from(source.values), [4]);
    assert.deepEqual(Array.from(source.b), [8]);
    assert.deepEqual(Array.from(source.d), [1]);
  });
});
