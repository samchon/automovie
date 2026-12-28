import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryTolerance as Tol } from "./AutoMovieGeometryTolerance";

const turnY = (deg: number): IAutoMovieQuaternion => {
  const half: number = (deg * Math.PI) / 360;
  return { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) };
};

describe("AutoMovieGeometryTolerance", () => {
  test("exports the canonical frozen visual approximation policy", () => {
    assert.deepEqual(Tol.POLICY, {
      maxRotationDegrees: 0.5,
      maxRelativePosition: 0.005,
      maxRelativeSize: 0.005,
    });
    assert.ok(Object.isFrozen(Tol.POLICY));
  });

  test("evaluates shortest orientation error inclusively at, below and above 0.5 deg with q/-q equivalence", () => {
    const base: IAutoMovieQuaternion = turnY(30);
    // Equivalent quaternions q and -q have zero error.
    assert.equal(Tol.rotationErrorDegrees(base, { x: -base.x, y: -base.y, z: -base.z, w: -base.w }), 0);
    assert.equal(Tol.withinRotation(base, { x: -base.x, y: -base.y, z: -base.z, w: -base.w }), true);
    // Unnormalized equivalent quaternion also gives zero error.
    assert.equal(Tol.withinRotation({ x: 0, y: 2 * base.y, z: 0, w: 2 * base.w }, base), true);

    // Measured poses below, at and above 0.5 deg inclusive.
    const below: IAutoMovieQuaternion = turnY(30.49);
    const exact: IAutoMovieQuaternion = turnY(30.5);
    const above: IAutoMovieQuaternion = turnY(30.51);
    assert.equal(Tol.withinRotation(below, base), true);
    assert.equal(Tol.withinRotation(exact, base), true);
    assert.equal(Tol.withinRotation(above, base), false);

    // Shortest arc across 360 deg wrap.
    assert.equal(Tol.withinRotation(turnY(359.6), turnY(0)), true);
    assert.equal(Tol.withinRotation(turnY(359.4), turnY(0)), false);

    // Degenerate zero quaternion never falsely passes.
    assert.equal(Tol.withinRotation({ x: 0, y: 0, z: 0, w: 0 }, base), false);
  });

  test("evaluates local-space position error with translation invariance and strict zero-extent handling", () => {
    // Use exact dyadic binary64 boundary: 0.5% of 25 m = 0.125 m (2^-3, exact in IEEE-754).
    const extent: number = 25;
    const expected: IAutoMovieVector3 = { x: 1, y: 2, z: 3 };
    const below: IAutoMovieVector3 = { x: 1.124, y: 2, z: 3 };
    const exact: IAutoMovieVector3 = { x: 1.125, y: 2, z: 3 };
    const above: IAutoMovieVector3 = { x: 1.126, y: 2, z: 3 };

    assert.equal(Tol.withinPosition(below, expected, extent), true);
    assert.equal(Tol.withinPosition(exact, expected, extent), true);
    assert.equal(Tol.withinPosition(above, expected, extent), false);

    // Translation invariance: far from world origin, the same 0.126 m error still fails (never scaled by world distance).
    const shift = (p: IAutoMovieVector3): IAutoMovieVector3 => ({
      x: p.x + 1_048_576,
      y: p.y - 2_097_152,
      z: p.z + 4_194_304,
    });
    assert.equal(Tol.withinPosition(shift(exact), shift(expected), extent), true);
    assert.equal(Tol.withinPosition(shift(above), shift(expected), extent), false);

    // Zero reference extent requires an explicit positive characteristic extent (no arbitrary 1 m fallback).
    assert.ok(Object.is(Tol.positionTolerance(0), NaN));
    assert.equal(Tol.withinPosition(expected, expected, 0), false);
    assert.equal(Tol.withinPosition(expected, expected, 0, 0), false);
    assert.equal(Tol.withinPosition({ x: 1.125, y: 2, z: 3 }, expected, 0, 25), true);
    assert.equal(Tol.withinPosition({ x: 1.126, y: 2, z: 3 }, expected, 0, 25), false);
  });

  test("evaluates size error inclusively at, below and above 0.5% with explicit zero-scale handling", () => {
    // 0.5% of 25 = 0.125 exact in IEEE-754 binary64.
    assert.equal(Tol.withinSize(25.124, 25), true);
    assert.equal(Tol.withinSize(25.125, 25), true);
    assert.equal(Tol.withinSize(25.126, 25), false);

    // Zero reference size refuses without a positive characteristic extent.
    assert.ok(Object.is(Tol.sizeTolerance(0), NaN));
    assert.equal(Tol.withinSize(0, 0), false);
    assert.equal(Tol.withinSize(0.125, 0, 25), true);
    assert.equal(Tol.withinSize(0.126, 0, 25), false);
  });
});
