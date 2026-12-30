import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieQuaternion,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { clampUnloadedAttitude } from "./clampUnloadedAttitude";

function readWorldTorque(
  curve: IAutoMovieStagedCurve,
  second: number,
  side: AutoMovieCompilerSide,
  moments: IAutoMovieVector3,
  mode: "grouped" | "multiply",
): {
  readonly q: IAutoMovieQuaternion;
  readonly omega: IAutoMovieVector3;
  readonly alpha: IAutoMovieVector3;
  readonly torque: IAutoMovieVector3;
} {
  const { piece, seconds } = Cubic.locateCurvePiece(curve.times, second, side);
  const read = (fn: typeof Cubic.cubicValue): IAutoMovieQuaternion => ({
    x: fn(curve.coefficients, 16 * piece + 0, seconds),
    y: fn(curve.coefficients, 16 * piece + 4, seconds),
    z: fn(curve.coefficients, 16 * piece + 8, seconds),
    w: fn(curve.coefficients, 16 * piece + 12, seconds),
  });
  const q = read(Cubic.cubicValue);
  const rate = read(Cubic.cubicRate);
  const acc = read(Cubic.cubicAcceleration);
  const norm = Q.dot(q, q);
  const back = { x: -q.x, y: -q.y, z: -q.z, w: q.w };
  const turn = (d: IAutoMovieQuaternion): IAutoMovieVector3 => {
    if (mode === "multiply") {
      const { x, y, z } = Q.multiply(d, back);
      return V.scale({ x, y, z }, 2 / norm);
    }
    return V.scale(
      V.subtract(V.subtract(V.scale(d, q.w), V.scale(q, d.w)), V.cross(d, q)),
      2 / norm,
    );
  };
  const omega = turn(rate);
  const alpha = V.subtract(turn(acc), V.scale(omega, (2 * Q.dot(rate, q)) / norm));
  const rot = Q.normalize(q);
  const inertia = (v: IAutoMovieVector3): IAutoMovieVector3 => {
    const local = Q.rotateVector(Q.inverse(rot), v);
    return Q.rotateVector(rot, {
      x: local.x * moments.x,
      y: local.y * moments.y,
      z: local.z * moments.z,
    });
  };
  const torque = V.add(inertia(alpha), V.cross(omega, inertia(omega)));
  return { q, omega, alpha, torque };
}

function makeHermiteAttitude(
  t0: number,
  t1: number,
  q0: readonly [number, number, number, number],
  dq0: readonly [number, number, number, number],
  q1: readonly [number, number, number, number],
  dq1: readonly [number, number, number, number],
): IAutoMovieStagedCurve {
  const coefficients = new Float64Array(16);
  for (let c = 0; c < 4; ++c) {
    Cubic.writeCubicPiece(coefficients, 4 * c, t1 - t0, q0[c]!, dq0[c]!, q1[c]!, dq1[c]!);
  }
  return {
    kind: "attitude",
    width: 4,
    times: Float64Array.of(t0, t1),
    coefficients,
  };
}

test("clamps 3D off-principal anisotropic spinning landing edge to exact zero world torque under both evaluators", (): void => {
  const q0: readonly [number, number, number, number] = [
    0.0005974528104532096,
    -0.0030950755529836806,
    -0.025126285549451628,
    0.9996793152466185,
  ];
  const omega0: IAutoMovieVector3 = { x: 0.012, y: -0.028, z: -0.22 };
  // q' = 1/2 (omega, 0) * q
  const dq0: readonly [number, number, number, number] = [
    0.5 * (omega0.x * q0[3] + omega0.y * q0[2] - omega0.z * q0[1]),
    0.5 * (omega0.y * q0[3] + omega0.z * q0[0] - omega0.x * q0[2]),
    0.5 * (omega0.z * q0[3] + omega0.x * q0[1] - omega0.y * q0[0]),
    0.5 * (-omega0.x * q0[0] - omega0.y * q0[1] - omega0.z * q0[2]),
  ];
  const dt = 0.05;
  // Slightly perturbed end state leaving ~0.01 rad/s² Hermite residual (< MAX_CLAMP_DIFF).
  const q1: readonly [number, number, number, number] = [
    q0[0] + dq0[0] * dt + 1e-6,
    q0[1] + dq0[1] * dt - 1e-6,
    q0[2] + dq0[2] * dt + 2e-6,
    q0[3] + dq0[3] * dt,
  ];
  const dq1: readonly [number, number, number, number] = [
    dq0[0] + 2e-5,
    dq0[1] - 2e-5,
    dq0[2] + 3e-5,
    dq0[3],
  ];
  const curve = makeHermiteAttitude(1.05, 1.05 + dt, q0, dq0, q1, dq1);
  const moments: IAutoMovieVector3 = { x: 0.6, y: 0.8, z: 0.3 };
  const inertia = Float64Array.of(moments.x, moments.y, moments.z, 0, 0, 0);

  const before = readWorldTorque(curve, 1.05, "right", moments, "grouped");
  assert.ok(V.length(before.torque) > 1e-4, "precondition: Hermite cubic has nonzero landing torque");

  const clamped = clampUnloadedAttitude(curve, [
    { second: 1.05, sign: 1, inertia },
  ]);
  assert.equal(clamped.times.length, 3, "splits the landing boundary piece once at midpoint");

  for (const mode of ["grouped", "multiply"] as const) {
    const after = readWorldTorque(clamped, 1.05, "right", moments, mode);
    assert.deepEqual(after.torque, { x: 0, y: 0, z: 0 }, `${mode} world torque must be exact zero`);
    assert.ok(V.distance(after.omega, before.omega) <= 1e-14, `${mode} preserves edge angular velocity`);
    assert.equal(after.q.x, before.q.x);
    assert.equal(after.q.y, before.q.y);
    assert.equal(after.q.z, before.q.z);
    assert.equal(after.q.w, before.q.w);
  }

  // Verify C² continuity across the internal midpoint split.
  const mid = clamped.times[1]!;
  for (const order of [Cubic.cubicValue, Cubic.cubicRate, Cubic.cubicAcceleration] as const) {
    for (let c = 0; c < 4; ++c) {
      const leftVal = order(clamped.coefficients, 4 * c, mid - clamped.times[0]!);
      const rightVal = order(clamped.coefficients, 16 + 4 * c, 0);
      assert.ok(Math.abs(leftVal - rightVal) <= 1e-12, `midpoint continuity failed for component ${c}`);
    }
  }
});

test("negative control: does not clamp genuine contact angular acceleration exceeding MAX_CLAMP_DIFF", (): void => {
  const q0: readonly [number, number, number, number] = [0, 0, 0, 1];
  const dq0: readonly [number, number, number, number] = [0, 0, 0, 0];
  // Large acceleration (~12 rad/s² >> 0.05 rad/s²) represents real contact torque, not Hermite noise.
  const q1: readonly [number, number, number, number] = [0, 0, 0.05, 0.99875];
  const dq1: readonly [number, number, number, number] = [0, 0, 0, 0];
  const curve = makeHermiteAttitude(1.05, 1.15, q0, dq0, q1, dq1);
  const inertia = Float64Array.of(0.6, 0.8, 0.3, 0, 0, 0);

  const result = clampUnloadedAttitude(curve, [{ second: 1.05, sign: 1, inertia }]);
  assert.equal(result, curve, "must leave genuine contact torque untouched");
});
