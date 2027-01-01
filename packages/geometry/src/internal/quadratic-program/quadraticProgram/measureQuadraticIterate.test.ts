import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { QuadraticData } from "./QuadraticData";
import { createQuadraticResiduals } from "./createQuadraticResiduals";
import { measureQuadraticIterate } from "./measureQuadraticIterate";

describe("measureQuadraticIterate", () => {
  // min x^2 - 4 x subject to x + s = 1, s >= 0, read at x = 1, s = 1/2,
  // z = 2, tau = 1, kappa = 0.
  const data: QuadraticData = {
    n: 1,
    m: 1,
    equalities: 0,
    p: Float64Array.of(2),
    q: Float64Array.of(-4),
    b: Float64Array.of(1),
    columns: Int32Array.of(0, 1),
    rows: Int32Array.of(0),
    values: Float64Array.of(1),
    originalRows: Int32Array.of(0),
    signs: Float64Array.of(1),
    d: Float64Array.of(1),
    e: Float64Array.of(1),
    c: 1,
    normq: 4,
    normb: 1,
  };
  const state = {
    x: Float64Array.of(1),
    s: Float64Array.of(0.5),
    z: Float64Array.of(2),
    tau: 1,
    kappa: 0,
  };

  test("reads the homogeneous residuals and inner products", () => {
    const residuals = createQuadraticResiduals(data);
    const reading = measureQuadraticIterate(data, state, residuals);
    // rx = -P x - A' z - q tau = -2 - 2 + 4; rz = A x + s - b tau = 1/2.
    assert.deepEqual(Array.from(reading.rx), [0]);
    assert.deepEqual(Array.from(reading.rz), [0.5]);
    assert.deepEqual(Array.from(residuals.px), [2]);
    assert.equal(reading.qx, -4);
    assert.equal(reading.bz, 2);
    assert.equal(reading.sz, 1);
    assert.equal(reading.xpx, 2);
    // q'x + b'z + x'Px / tau + kappa = -4 + 2 + 2.
    assert.equal(reading.rt, 0);
    assert.equal(reading.ratio, 0);
  });

  test("retains a product tail after opposing dual entries cancel in either order", () => {
    // (1 + h)(1 - h) rounds to one, but the exact sum with -1 is -h².
    const h = 1 / 134217728;
    for (const reverse of [false, true]) {
      const pair = (a: number, b: number) => reverse ? Float64Array.of(b, a) : Float64Array.of(a, b);
      const input: QuadraticData = {
        ...data, m: 2, p: Float64Array.of(0), q: Float64Array.of(0),
        columns: Int32Array.of(0, 2), rows: Int32Array.of(0, 1),
        values: pair(1 + h, -1), b: pair(1 + h, -1), e: pair(1, 1),
        originalRows: Int32Array.of(0, 1), signs: pair(1, 1), normq: 0, normb: 1 + h,
      };
      const reading = measureQuadraticIterate(input, {
        ...state, x: Float64Array.of(0), s: pair(0, 0), z: pair(1 - h, 1),
      }, createQuadraticResiduals(input));
      assert.equal(reading.rx[0], h * h);
      assert.equal(reading.bz, -h * h);
      assert.equal(reading.rt, -h * h);
    }
  });

  test("reads both objectives, their gap and the scaled residual norms", () => {
    const reading = measureQuadraticIterate(data, state, createQuadraticResiduals(data));
    // Primal x^2 - 4 x = -3; dual -b'z - x'Px / 2 = -3.
    assert.equal(reading.objective, -3);
    assert.equal(reading.dualObjective, -3);
    assert.equal(reading.gap, 0);
    assert.equal(reading.relativeGap, 0);
    // |rz| / max(1, |b| + |x| + |s|) = 0.5 / 2.5.
    assert.equal(reading.primalResidual, 0.2);
    assert.equal(reading.dualResidual, 0);
    // |A' z| / max(1, |z|) = 1 and max(|P x| / max(1, |x|), |A x + s| /
    // max(1, |x| + |s|)) = max(2, 1).
    assert.equal(reading.primalInfeasibility, 1);
    assert.equal(reading.dualInfeasibility, 2);
  });
});
