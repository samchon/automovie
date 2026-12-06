import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IQuadraticStepWorkspace } from "./IQuadraticStepWorkspace";
import type { QuadraticData } from "./QuadraticData";
import { prepareQuadraticStepSchur } from "./prepareQuadraticStepSchur";

describe("prepareQuadraticStepSchur", () => {
  const data: QuadraticData = {
    n: 1,
    m: 1,
    equalities: 0,
    p: Float64Array.of(6),
    q: Float64Array.of(7),
    b: Float64Array.of(11),
    columns: Int32Array.of(0, 1),
    rows: Int32Array.of(0),
    values: Float64Array.of(1),
    originalRows: Int32Array.of(0),
    signs: Float64Array.of(1),
    d: Float64Array.of(1),
    e: Float64Array.of(1),
    c: 1,
    normq: 7,
    normb: 11,
  };
  const state = {
    x: Float64Array.of(2),
    s: Float64Array.of(1),
    z: Float64Array.of(1),
    tau: 2,
    kappa: 4,
  };
  const workspace = (): IQuadraticStepWorkspace => ({
    rhs: new Float64Array(2),
    offset: new Float64Array(1),
    pair: new Float64Array(2),
    sum: Float64Array.of(99, 99),
    normalizedHessian: new Float64Array(1),
    direction: {
      x: new Float64Array(1),
      s: new Float64Array(1),
      z: new Float64Array(1),
      tau: 0,
      kappa: 0,
    },
  });

  test("forms the homogeneous denominator from the diagonal Hessian", () => {
    // x / tau = 1, P x / tau = 6; kappa / tau - q c + (Px)x - 2 (Px) c - b c'
    // = 2 - 21 + 6 - 36 - 55 = -104 for c = (3, 5).
    const space = workspace();
    const schur = prepareQuadraticStepSchur(data, state, Float64Array.of(3, 5), undefined, space);
    assert.equal(schur.normalizedHessian, space.normalizedHessian);
    assert.deepEqual(Array.from(schur.normalizedHessian), [6]);
    assert.equal(schur.denominator, -104);
  });

  test("uses a supplied Hessian product instead of the diagonal", () => {
    // P x / tau = 8 / 2 = 4: 2 - 21 + 4 - 24 - 55 = -94.
    const schur = prepareQuadraticStepSchur(
      data,
      state,
      Float64Array.of(3, 5),
      Float64Array.of(8),
      workspace(),
    );
    assert.deepEqual(Array.from(schur.normalizedHessian), [4]);
    assert.equal(schur.denominator, -94);
  });
});
