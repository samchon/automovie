import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryMath } from "./AutoMovieGeometryMath";
import { AutoMovieGeometryTolerance } from "./AutoMovieGeometryTolerance";

const turnY = (deg: number): IAutoMovieQuaternion => {
  const half: number = (deg * Math.PI) / 360;
  return { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) };
};

describe("AutoMovieGeometryTolerance", () => {
  test("exports the canonical frozen visual approximation policy", () => {
    assert.deepEqual(AutoMovieGeometryTolerance.POLICY, {
      maxRotationDegrees: 0.5,
      maxRelativePosition: 0.005,
      maxRelativeSize: 0.005,
    });
    assert.ok(Object.isFrozen(AutoMovieGeometryTolerance.POLICY));
  });

  test("evaluates shortest orientation error inclusively at, below and above 0.5 deg with q/-q equivalence", () => {
    const base: IAutoMovieQuaternion = turnY(30);
    // Equivalent quaternions q and -q (including non-axis and scaled pairs) give exact 0 error.
    assert.equal(AutoMovieGeometryTolerance.rotationErrorDegrees(base, { x: -base.x, y: -base.y, z: -base.z, w: -base.w }), 0);
    assert.equal(AutoMovieGeometryTolerance.withinRotation(base, { x: -base.x, y: -base.y, z: -base.z, w: -base.w }), true);
    const diag: IAutoMovieQuaternion = { x: 1, y: 1, z: 0, w: 0 };
    const negDiag: IAutoMovieQuaternion = { x: -1, y: -1, z: 0, w: 0 };
    const scaledDiag: IAutoMovieQuaternion = { x: -3.5, y: -3.5, z: 0, w: 0 };
    assert.equal(AutoMovieGeometryTolerance.rotationErrorDegrees(diag, diag), 0);
    assert.equal(AutoMovieGeometryTolerance.rotationErrorDegrees(diag, negDiag), 0);
    assert.equal(AutoMovieGeometryTolerance.rotationErrorDegrees(diag, scaledDiag), 0);
    assert.equal(AutoMovieGeometryTolerance.withinRotation(diag, negDiag, 0), true);
    assert.equal(AutoMovieGeometryTolerance.withinRotation(diag, scaledDiag, 0), true);
    // 4-component non-axis quaternions where left-associated subtraction would leave rounding residual.
    for (const q of [
      { x: 0.1, y: 0.7, z: 0.8, w: 1 },
      { x: 0.1, y: 1, z: 1, w: 1 },
    ] as const) {
      const neg: IAutoMovieQuaternion = { x: -q.x, y: -q.y, z: -q.z, w: -q.w };
      const scaled: IAutoMovieQuaternion = { x: 4 * q.x, y: 4 * q.y, z: 4 * q.z, w: 4 * q.w };
      assert.equal(AutoMovieGeometryTolerance.rotationErrorDegrees(q, q), 0);
      assert.equal(AutoMovieGeometryTolerance.rotationErrorDegrees(q, neg), 0);
      assert.equal(AutoMovieGeometryTolerance.rotationErrorDegrees(q, scaled), 0);
      assert.equal(AutoMovieGeometryTolerance.withinRotation(q, q, 0), true);
      assert.equal(AutoMovieGeometryTolerance.withinRotation(q, neg, 0), true);
      assert.equal(AutoMovieGeometryTolerance.withinRotation(q, scaled, 0), true);
    }

    // Exact angle calibration at 90 deg and 180 deg.
    assert.ok(Math.abs(AutoMovieGeometryTolerance.rotationErrorDegrees(turnY(90), turnY(0)) - 90) < 1e-12);
    assert.ok(Math.abs(AutoMovieGeometryTolerance.rotationErrorDegrees(turnY(180), turnY(0)) - 180) < 1e-12);

    // Exact inclusive ±0.50 deg vs ±0.51 deg against identity via deterministic AutoMovieGeometryMath and ±q.
    const id: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    const negId: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: -1 };
    const wrappedH: number = AutoMovieGeometryMath.radians(AutoMovieGeometryMath.shortestDegrees(720 - 0.5 - -360)) / 2;
    const wrappedQ: IAutoMovieQuaternion = { x: 0, y: 0, z: AutoMovieGeometryMath.sin(wrappedH), w: AutoMovieGeometryMath.cos(wrappedH) };
    assert.equal(AutoMovieGeometryTolerance.withinRotation(wrappedQ, id), true);
    assert.equal(AutoMovieGeometryTolerance.withinRotation(wrappedQ, negId), true);
    for (const axis of ["x", "y", "z"] as const) {
      for (const deg of [-0.5, 0.5] as const) {
        const h: number = AutoMovieGeometryMath.radians(deg) / 2;
        const s: number = AutoMovieGeometryMath.sin(h);
        const q: IAutoMovieQuaternion = {
          x: axis === "x" ? s : 0,
          y: axis === "y" ? s : 0,
          z: axis === "z" ? s : 0,
          w: AutoMovieGeometryMath.cos(h),
        };
        const negQ: IAutoMovieQuaternion = { x: -q.x, y: -q.y, z: -q.z, w: -q.w };
        assert.equal(AutoMovieGeometryTolerance.withinRotation(q, id), true, `expected ${axis} ${deg} deg vs id to pass`);
        assert.equal(AutoMovieGeometryTolerance.withinRotation(negQ, id), true, `expected -q ${axis} ${deg} deg vs id to pass`);
        assert.equal(AutoMovieGeometryTolerance.withinRotation(q, negId), true, `expected ${axis} ${deg} deg vs -id to pass`);
      }
      for (const deg of [-0.51, 0.51, -0.500001, 0.500001] as const) {
        const h: number = AutoMovieGeometryMath.radians(deg) / 2;
        const s: number = AutoMovieGeometryMath.sin(h);
        const q: IAutoMovieQuaternion = {
          x: axis === "x" ? s : 0,
          y: axis === "y" ? s : 0,
          z: axis === "z" ? s : 0,
          w: AutoMovieGeometryMath.cos(h),
        };
        const negQ: IAutoMovieQuaternion = { x: -q.x, y: -q.y, z: -q.z, w: -q.w };
        assert.equal(AutoMovieGeometryTolerance.withinRotation(q, id), false, `expected ${axis} ${deg} deg vs id to fail`);
        assert.equal(AutoMovieGeometryTolerance.withinRotation(negQ, id), false, `expected -q ${axis} ${deg} deg vs id to fail`);
        assert.equal(AutoMovieGeometryTolerance.withinRotation(q, negId), false, `expected ${axis} ${deg} deg vs -id to fail`);
      }
    }

    // Measured poses below, near/at and above 0.5 deg inclusive.
    const below: IAutoMovieQuaternion = turnY(30.4999);
    const exact: IAutoMovieQuaternion = turnY(30.5);
    const above: IAutoMovieQuaternion = turnY(30.5001);
    assert.equal(AutoMovieGeometryTolerance.withinRotation(below, base), true);
    assert.equal(AutoMovieGeometryTolerance.withinRotation(exact, base), true);
    assert.equal(AutoMovieGeometryTolerance.withinRotation(above, base), false);

    // Overrides may tighten (e.g. 0.1 deg) but can never relax canonical 0.5 deg limit.
    assert.equal(AutoMovieGeometryTolerance.withinRotation(turnY(30.05), base, 0.1), true);
    assert.equal(AutoMovieGeometryTolerance.withinRotation(turnY(30.2), base, 0.1), false);
    assert.equal(AutoMovieGeometryTolerance.withinRotation(base, base, 0.6), false);

    // Shortest arc across 360 deg wrap.
    assert.equal(AutoMovieGeometryTolerance.withinRotation(turnY(359.6), turnY(0)), true);
    assert.equal(AutoMovieGeometryTolerance.withinRotation(turnY(359.4), turnY(0)), false);

    // Degenerate zero or NaN quaternion never falsely passes.
    assert.equal(AutoMovieGeometryTolerance.withinRotation({ x: 0, y: 0, z: 0, w: 0 }, base), false);
    assert.equal(AutoMovieGeometryTolerance.withinRotation({ x: NaN, y: 0, z: 0, w: 1 }, base), false);
  });

  test("measures unsigned error when squaring the components would leave binary64", () => {
    for (const scale of [1e-200, 1, 1e200]) {
      const actual = { x: -scale, y: 4 * scale, z: scale };
      const expected = { x: -scale, y: 0, z: -2 * scale };
      for (const error of [AutoMovieGeometryTolerance.positionError(actual, expected), AutoMovieGeometryTolerance.positionError(expected, actual)])
        assert.ok(Math.abs(error / scale - 5) <= 4 * Number.EPSILON);
    }
  });

  test("evaluates local-space position error with translation invariance and strict zero-extent handling", () => {
    // Use exact dyadic binary64 boundary: 0.5% of 25 m = 0.125 m (2^-3, exact in IEEE-754).
    const extent: number = 25;
    const expected: IAutoMovieVector3 = { x: 1, y: 2, z: 3 };
    const below: IAutoMovieVector3 = { x: 1.124999, y: 2, z: 3 };
    const exact: IAutoMovieVector3 = { x: 1.125, y: 2, z: 3 };
    const above: IAutoMovieVector3 = { x: 1.125001, y: 2, z: 3 };

    assert.equal(AutoMovieGeometryTolerance.withinPosition(below, expected, extent), true);
    assert.equal(AutoMovieGeometryTolerance.withinPosition(exact, expected, extent), true);
    assert.equal(AutoMovieGeometryTolerance.withinPosition(above, expected, extent), false);

    // Translation invariance: far from world origin, the same error above 0.125 m still fails.
    const shift = (p: IAutoMovieVector3): IAutoMovieVector3 => ({
      x: p.x + 1_048_576,
      y: p.y - 2_097_152,
      z: p.z + 4_194_304,
    });
    assert.equal(AutoMovieGeometryTolerance.withinPosition(shift(exact), shift(expected), extent), true);
    assert.equal(AutoMovieGeometryTolerance.withinPosition(shift(above), shift(expected), extent), false);

    // Invalid (NaN / negative / infinite) reference must NOT fall back to characteristicExtent.
    assert.ok(Object.is(AutoMovieGeometryTolerance.positionTolerance(NaN, 25), NaN));
    assert.ok(Object.is(AutoMovieGeometryTolerance.positionTolerance(-1, 25), NaN));
    assert.ok(Object.is(AutoMovieGeometryTolerance.positionTolerance(Infinity, 25), NaN));
    assert.equal(AutoMovieGeometryTolerance.withinPosition(expected, expected, NaN, 25), false);
    assert.equal(AutoMovieGeometryTolerance.withinPosition(expected, expected, -1, 25), false);

    // Exact zero reference extent requires an explicit positive characteristic extent.
    assert.ok(Object.is(AutoMovieGeometryTolerance.positionTolerance(0), NaN));
    assert.equal(AutoMovieGeometryTolerance.withinPosition(expected, expected, 0), false);
    assert.equal(AutoMovieGeometryTolerance.withinPosition(expected, expected, 0, 0), false);
    assert.equal(AutoMovieGeometryTolerance.withinPosition({ x: 1.125, y: 2, z: 3 }, expected, 0, 25), true);
    assert.equal(AutoMovieGeometryTolerance.withinPosition({ x: 1.125001, y: 2, z: 3 }, expected, 0, 25), false);

    // Overrides may tighten but never relax canonical 0.005 limit.
    assert.equal(AutoMovieGeometryTolerance.withinPosition({ x: 1.025, y: 2, z: 3 }, expected, extent, undefined, 0.001), true);
    assert.equal(AutoMovieGeometryTolerance.withinPosition({ x: 1.05, y: 2, z: 3 }, expected, extent, undefined, 0.001), false);
    assert.ok(Object.is(AutoMovieGeometryTolerance.positionTolerance(extent, undefined, 0.01), NaN));
    assert.equal(AutoMovieGeometryTolerance.withinPosition(expected, expected, extent, undefined, 0.01), false);
  });

  test("evaluates size error inclusively at, below and above 0.5% with explicit zero-scale handling", () => {
    // 0.5% of 25 = 0.125 exact in IEEE-754 binary64.
    assert.equal(AutoMovieGeometryTolerance.withinSize(25.124999, 25), true);
    assert.equal(AutoMovieGeometryTolerance.withinSize(25.125, 25), true);
    assert.equal(AutoMovieGeometryTolerance.withinSize(25.125001, 25), false);

    // Invalid (NaN / infinite) reference must NOT fall back to characteristicExtent.
    assert.ok(Object.is(AutoMovieGeometryTolerance.sizeTolerance(NaN, 25), NaN));
    assert.ok(Object.is(AutoMovieGeometryTolerance.sizeTolerance(Infinity, 25), NaN));
    assert.equal(AutoMovieGeometryTolerance.withinSize(0, NaN, 25), false);

    // Exact zero reference size refuses without a positive characteristic extent.
    assert.ok(Object.is(AutoMovieGeometryTolerance.sizeTolerance(0), NaN));
    assert.equal(AutoMovieGeometryTolerance.withinSize(0, 0), false);
    assert.equal(AutoMovieGeometryTolerance.withinSize(0.125, 0, 25), true);
    assert.equal(AutoMovieGeometryTolerance.withinSize(0.125001, 0, 25), false);

    // Overrides may tighten but never relax canonical 0.005 limit.
    assert.equal(AutoMovieGeometryTolerance.withinSize(25.025, 25, undefined, 0.001), true);
    assert.equal(AutoMovieGeometryTolerance.withinSize(25.05, 25, undefined, 0.001), false);
    assert.ok(Object.is(AutoMovieGeometryTolerance.sizeTolerance(25, undefined, 0.01), NaN));
    assert.equal(AutoMovieGeometryTolerance.withinSize(25, 25, undefined, 0.01), false);
  });
});
