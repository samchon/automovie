import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { QuadraticData } from "./QuadraticData";
import { multiplyHessian } from "./multiplyHessian";

describe("multiplyHessian", () => {
  const data = (
    p: number[],
    edges: QuadraticData["edges"],
  ): QuadraticData => ({
    n: p.length,
    m: 0,
    equalities: 0,
    p: Float64Array.from(p),
    q: new Float64Array(p.length),
    b: new Float64Array(0),
    columns: new Int32Array(p.length + 1),
    rows: new Int32Array(0),
    values: new Float64Array(0),
    originalRows: new Int32Array(0),
    signs: new Float64Array(0),
    d: new Float64Array(p.length),
    e: new Float64Array(0),
    c: 1,
    normq: 0,
    normb: 0,
    edges,
  });

  test("applies the diagonal and both halves of each symmetric edge", () => {
    // [[2, 0, 5], [0, 3, 0], [5, 0, 4]] (1, 10, 100) = (502, 30, 405).
    const product = multiplyHessian(
      data([2, 3, 4], [{ row: 0, column: 2, value: 5 }]),
      Float64Array.of(1, 10, 100),
    );
    assert.deepEqual(Array.from(product), [502, 30, 405]);
  });

  test("writes into a supplied product and reads a diagonal-only Hessian", () => {
    const product: Float64Array = Float64Array.of(9, 9);
    const out = multiplyHessian(data([2, 3], undefined), Float64Array.of(1, -1), product);
    assert.equal(out, product);
    assert.deepEqual(Array.from(product), [2, -3]);
  });

  test("subtracts each edge term from the compensated gradient", () => {
    // 1 - (1 + 2^-30)^2 = -2^-29 - 2^-60: the high part keeps -2^-29 and the
    // low part the product's rounding error -2^-60.
    const v: number = 1 + 2 ** -30;
    const gradient: Float64Array = Float64Array.of(1, 0, 0, 0, 0, 0);
    multiplyHessian(
      data([1, 1, 1], [{ row: 0, column: 2, value: v }]),
      Float64Array.of(0, 0, v),
      undefined,
      gradient,
    );
    assert.equal(gradient[0], -(2 ** -29));
    assert.equal(gradient[1], -(2 ** -60));
  });
});
