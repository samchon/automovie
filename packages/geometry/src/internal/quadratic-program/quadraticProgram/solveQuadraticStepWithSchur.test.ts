import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IQuadraticStepWorkspace } from "./IQuadraticStepWorkspace";
import type { QuadraticData } from "./QuadraticData";
import { solveQuadraticStepWithSchur } from "./solveQuadraticStepWithSchur";

describe("solveQuadraticStepWithSchur", () => {
  const data = {
    n: 1,
    m: 1,
    equalities: 0,
    q: Float64Array.of(1),
    b: Float64Array.of(1),
  } as QuadraticData;
  const state = {
    x: Float64Array.of(1),
    s: Float64Array.of(1),
    z: Float64Array.of(2),
    tau: 1,
    kappa: 3,
  };
  const reading = {
    rx: Float64Array.of(2),
    rz: Float64Array.of(4),
    rt: 6,
  } as Parameters<typeof solveQuadraticStepWithSchur>[2];
  const workspace = (): IQuadraticStepWorkspace => ({
    rhs: new Float64Array(2),
    offset: new Float64Array(1),
    pair: new Float64Array(2),
    sum: new Float64Array(2),
    normalizedHessian: new Float64Array(1),
    direction: {
      x: new Float64Array(1),
      s: new Float64Array(1),
      z: new Float64Array(1),
      tau: 0,
      kappa: 0,
    },
  });
  const schur = () => ({ normalizedHessian: Float64Array.of(4), denominator: 2 });

  test("recovers the homogeneous direction from one KKT solve", () => {
    // sigma = 1/2, mu = 2: rhs = ((1 - sigma) rx, s - (1 - sigma) rz) =
    // (1, -1). With the solve (3, 5): rk = tau kappa - sigma mu = 2; tau =
    // ((1 - sigma) rt - rk / tau + q 3 + 2 (4) 3 + b 5) / 2 = 33 / 2;
    // kappa = -(rk + kappa tau) / tau = -51.5; x = 3 + tau, z = 5 - tau,
    // s = -s - (s / z) z_step.
    let seen: number[] = [];
    const space = workspace();
    const direction = solveQuadraticStepWithSchur(
      data,
      state,
      reading,
      (rhs: Float64Array) => {
        seen = Array.from(rhs);
        return Float64Array.of(3, 5);
      },
      Float64Array.of(1, -1),
      0.5,
      2,
      1,
      schur,
      space,
    );
    assert.deepEqual(seen, [1, -1]);
    assert.equal(direction, space.direction);
    assert.ok(direction !== undefined);
    assert.equal(direction.tau, 16.5);
    assert.equal(direction.kappa, -51.5);
    assert.deepEqual(Array.from(direction.x), [19.5]);
    assert.deepEqual(Array.from(direction.z), [-11.5]);
    assert.deepEqual(Array.from(direction.s), [4.75]);
  });

  test("adds the damped affine corrector to the cone and tau rows", () => {
    // Offset (s z + a_s a_z - sigma mu) / z = (2 + 1 - 1) / 2 = 1, and
    // rk = 3 - 1 + 1 = 3, so tau = 32 / 2 = 16.
    const direction = solveQuadraticStepWithSchur(
      data,
      state,
      reading,
      () => Float64Array.of(3, 5),
      Float64Array.of(1, -1),
      0.5,
      2,
      1,
      schur,
      workspace(),
      { x: Float64Array.of(0), s: Float64Array.of(1), z: Float64Array.of(1), tau: 1, kappa: 1 },
    );
    assert.ok(direction !== undefined);
    assert.equal(direction.tau, 16);
    assert.equal(direction.kappa, -51);
    assert.deepEqual(Array.from(direction.x), [19]);
    assert.deepEqual(Array.from(direction.s), [4.5]);
  });

  test("keeps the Schur numerator when a bound product rounds to its opposite", () => {
    // With rt = kappa and q + 2Px/tau = -1, the numerator is
    // -1 + (1 + h)(1 - h) = -h² even though the product rounds to one.
    const h = 1 / 134217728;
    const direction = solveQuadraticStepWithSchur(
      { ...data, q: Float64Array.of(-9), b: Float64Array.of(1 + h) },
      state,
      { ...reading, rt: 3 },
      () => Float64Array.of(1, 1 - h),
      Float64Array.of(0, 0),
      0,
      0,
      1,
      schur,
      workspace(),
    );
    assert.ok(direction !== undefined);
    assert.equal(direction.tau, -h * h / 2);
  });

  test("returns undefined when the KKT solve fails", () => {
    assert.equal(
      solveQuadraticStepWithSchur(
        data,
        state,
        reading,
        () => undefined,
        Float64Array.of(1, -1),
        0.5,
        2,
        1,
        schur,
        workspace(),
      ),
      undefined,
    );
  });
});
