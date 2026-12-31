import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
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
  const { piece, seconds } = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(curve.times, second, side);
  const read = (fn: typeof AutoMovieGeometryCubicPieceOperations.cubicValue): IAutoMovieQuaternion => ({
    x: fn(curve.coefficients, 16 * piece + 0, seconds),
    y: fn(curve.coefficients, 16 * piece + 4, seconds),
    z: fn(curve.coefficients, 16 * piece + 8, seconds),
    w: fn(curve.coefficients, 16 * piece + 12, seconds),
  });
  const q = read(AutoMovieGeometryCubicPieceOperations.cubicValue);
  const rate = read(AutoMovieGeometryCubicPieceOperations.cubicRate);
  const acc = read(AutoMovieGeometryCubicPieceOperations.cubicAcceleration);
  const norm = AutoMovieGeometryQuaternion.dot(q, q);
  const back = { x: -q.x, y: -q.y, z: -q.z, w: q.w };
  const turn = (d: IAutoMovieQuaternion): IAutoMovieVector3 => {
    if (mode === "multiply") {
      const { x, y, z } = AutoMovieGeometryQuaternion.multiply(d, back);
      return AutoMovieGeometryVector3.scale({ x, y, z }, 2 / norm);
    }
    return AutoMovieGeometryVector3.scale(
      AutoMovieGeometryVector3.subtract(AutoMovieGeometryVector3.subtract(AutoMovieGeometryVector3.scale(d, q.w), AutoMovieGeometryVector3.scale(q, d.w)), AutoMovieGeometryVector3.cross(d, q)),
      2 / norm,
    );
  };
  const omega = turn(rate);
  const alpha = AutoMovieGeometryVector3.subtract(turn(acc), AutoMovieGeometryVector3.scale(omega, (2 * AutoMovieGeometryQuaternion.dot(rate, q)) / norm));
  const rot = AutoMovieGeometryQuaternion.normalize(q);
  const inertia = (v: IAutoMovieVector3): IAutoMovieVector3 => {
    const local = AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.inverse(rot), v);
    return AutoMovieGeometryQuaternion.rotateVector(rot, {
      x: local.x * moments.x,
      y: local.y * moments.y,
      z: local.z * moments.z,
    });
  };
  const torque = AutoMovieGeometryVector3.add(inertia(alpha), AutoMovieGeometryVector3.cross(omega, inertia(omega)));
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
    AutoMovieGeometryCubicPieceOperations.writeCubicPiece(coefficients, 4 * c, t1 - t0, q0[c]!, dq0[c]!, q1[c]!, dq1[c]!);
  }
  return {
    kind: "attitude",
    width: 4,
    times: Float64Array.of(t0, t1),
    coefficients,
  };
}

/** A tenth of a tolerance of 0.1 degrees, radians. */
const LIMIT: number = Math.PI / 18_000;

test.each([-1, 1] as const)("a rounded midpoint retains both ends and a smooth join for side %i", (sign) => {
  const start = 2 ** 38;
  const span = 3 * 2 ** -14;
  const end = start + span;
  const curve = makeHermiteAttitude(start, end, [0, 0, 0, 1], [0, 0, 0, 0],
    [0, 0, span * span / 2, 1], [0, 0, span, 0]);
  const clamped = clampUnloadedAttitude(curve, [{ second: sign < 0 ? end : start, sign, inertia: null }], LIMIT);
  const h = clamped.times[1]! - start;
  assert.equal(clamped.times.length, 3);
  assert.notEqual(h, span - h);
  for (const read of [AutoMovieGeometryCubicPieceOperations.cubicValue, AutoMovieGeometryCubicPieceOperations.cubicRate, AutoMovieGeometryCubicPieceOperations.cubicAcceleration]) {
    const left = read(clamped.coefficients, 8, h);
    const right = read(clamped.coefficients, 24, 0);
    assert.ok(Math.abs(left - right) < 1e-14);
    if (read === AutoMovieGeometryCubicPieceOperations.cubicAcceleration) continue;
    assert.ok(Math.abs(read(clamped.coefficients, 8, 0) - read(curve.coefficients, 8, 0)) < 1e-14);
    assert.ok(Math.abs(read(clamped.coefficients, 24, span - h) - read(curve.coefficients, 8, span)) < 1e-14);
  }
});

test.each([-1, 1])("an unloaded principal turn has exactly zero edge torque in direction %i", (sign) => {
  const moments = { x: 0.6, y: 0.8, z: 0.3 };
  const inertia = Float64Array.of(moments.x, moments.y, moments.z, 0, 0, 0);
  const spin = sign * 0.031;
  const origin = [0, 0, 0, 1] as const;
  const rate = [0, 0, spin, 0] as const;
  const release = makeHermiteAttitude(0.64, 0.65,
    [1e-30, 0, -0.01 * spin, 1 - 0.00005 * spin * spin], [0, 0, spin, 0.01 * spin * spin],
    origin, rate);
  const landing = makeHermiteAttitude(1.05, 1.06,
    [0, 0, 1e-10, 1], [0, 0, 0, 0], [0, 0, 2e-5, 0.9999999998], [0, 0, 0.004, -8e-8]);
  const takes = clampUnloadedAttitude(release, [{ second: 0.65, sign: -1, inertia }], LIMIT,
    new Map([[0.65, { values: Float64Array.from(origin), rates: Float64Array.from(rate) }]]));
  const lands = clampUnloadedAttitude(landing, [{ second: 1.05, sign: 1, inertia }], LIMIT);
  for (const mode of ["grouped", "multiply"] as const) {
    const leaves = readWorldTorque(takes, 0.65, "left", moments, mode);
    const stops = readWorldTorque(lands, 1.05, "right", moments, mode);
    assert.equal(AutoMovieGeometryVector3.length(leaves.torque), 0);
    assert.equal(AutoMovieGeometryVector3.length(stops.torque), 0);
    assert.ok(Math.abs(leaves.omega.z - 2 * spin) < 1e-14);
    assert.equal(AutoMovieGeometryVector3.length(stops.omega), 0);
    assert.equal(stops.q.z, 1e-10);
  }
});

test("clamps 3D off-principal anisotropic spinning landing edge to no world torque under both evaluators", (): void => {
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
  // The end differs so little that the Hermite cubic lacks about 0.01 rad/s². `LIMIT` allows 24 LIMIT / dt² = 1.7 rad/s².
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
  assert.ok(AutoMovieGeometryVector3.length(before.torque) > 1e-4, "precondition: Hermite cubic has nonzero landing torque");

  const clamped = clampUnloadedAttitude(curve, [
    { second: 1.05, sign: 1, inertia },
  ], LIMIT);
  assert.equal(clamped.times.length, 3, "splits the landing boundary piece once at midpoint");

  for (const mode of ["grouped", "multiply"] as const) {
    const after = readWorldTorque(clamped, 1.05, "right", moments, mode);
    // A moment of 1e-12 N m moves a load of 1 N by 1e-12 m, which is the rounding of places some metres away.
    assert.ok(AutoMovieGeometryVector3.length(after.torque) <= 1e-12, `${mode} world torque must vanish, not ${AutoMovieGeometryVector3.length(after.torque)}`);
    assert.ok(AutoMovieGeometryVector3.distance(after.omega, before.omega) <= 1e-14, `${mode} preserves edge angular velocity`);
    assert.equal(after.q.x, before.q.x);
    assert.equal(after.q.y, before.q.y);
    assert.equal(after.q.z, before.q.z);
    assert.equal(after.q.w, before.q.w);
  }

  // Verify C² continuity across the internal midpoint split.
  const mid = clamped.times[1]!;
  for (const order of [AutoMovieGeometryCubicPieceOperations.cubicValue, AutoMovieGeometryCubicPieceOperations.cubicRate, AutoMovieGeometryCubicPieceOperations.cubicAcceleration] as const) {
    for (let c = 0; c < 4; ++c) {
      const leftVal = order(clamped.coefficients, 4 * c, mid - clamped.times[0]!);
      const rightVal = order(clamped.coefficients, 16 + 4 * c, 0);
      assert.ok(Math.abs(leftVal - rightVal) <= 1e-12, `midpoint continuity failed for component ${c}`);
    }
  }
});

test("negative control: does not clamp genuine contact angular acceleration that would turn it further than the limit", (): void => {
  const q0: readonly [number, number, number, number] = [0, 0, 0, 1];
  const dq0: readonly [number, number, number, number] = [0, 0, 0, 0];
  // The begin accelerates by 2 (6 * 0.05 / 0.1²) = 60 rad/s², where the limit allows 24 LIMIT / 0.1² = 0.4 rad/s².
  const q1: readonly [number, number, number, number] = [0, 0, 0.05, 0.99875];
  const dq1: readonly [number, number, number, number] = [0, 0, 0, 0];
  const curve = makeHermiteAttitude(1.05, 1.15, q0, dq0, q1, dq1);
  const inertia = Float64Array.of(0.6, 0.8, 0.3, 0, 0, 0);

  const result = clampUnloadedAttitude(curve, [{ second: 1.05, sign: 1, inertia }], LIMIT);
  assert.equal(result, curve, "must leave genuine contact torque untouched");
});
