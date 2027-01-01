import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { prepareFitRigidMeshTransform } from "./prepareFitRigidMeshTransform";

const tetrahedron = [0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 3];
const corners = [0, 1, 2, 3];
const rounding = 8 * 24 * 6 * 32 * Number.EPSILON;

describe("prepareFitRigidMeshTransform", () => {
  test("rejects either sign of overflow in the selected target only", () => {
    for (const edge of [-Number.MAX_VALUE, Number.MAX_VALUE]) {
      const target = [edge, 0, 0, -edge, 0, 0, -edge, 0, 0, 0, 0, 0];
      const fit = prepareFitRigidMeshTransform(tetrahedron, [0, 1, 2]);
      assert.throws(() => fit(target), /overflowed its coordinate arithmetic/);
      const single = prepareFitRigidMeshTransform(tetrahedron, [0]);
      assert.equal(single(target).targetCenter.x, edge);
    }
  });

  test("fits proper rotations and translations without mutating correspondences", () => {
    const reference = [...tetrahedron];
    const fit = prepareFitRigidMeshTransform(reference, corners);
    for (const [target, expected] of [
      [[4, 5, 6, 4, 6, 6, 2, 5, 6, 4, 5, 9], { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 }],
      [[4, 5, 6, 5, 5, 6, 4, 3, 6, 4, 5, 3], { x: 1, y: 0, z: 0, w: 0 }],
      [[4, 5, 6, 4, 6, 6, 4, 5, 8, 7, 5, 6], { x: 0.5, y: 0.5, z: 0.5, w: 0.5 }],
    ] satisfies [number[], IAutoMovieQuaternion][]) {
      const original = [...target];
      rotationNear(fit(target).rotation, expected);
      transformed(reference, target).forEach((value, index) => near(value, original[index]!));
      assert.deepEqual(target, original);
    }
    assert.deepEqual(reference, tetrahedron);
  });

  test("centers large translations and keeps rotations across coordinate scales", () => {
    const quarter = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
    const target = [0, 0, 0, 0, 1, 0, -2, 0, 0, 0, 0, 3];
    for (const scale of [1e-150, 1e150]) {
      const fit = prepareFitRigidMeshTransform(tetrahedron.map((value) => value * scale), corners);
      rotationNear(fit(target.map((value) => value * scale)).rotation, quarter);
    }
    const offset = 2 ** 49;
    const distant = prepareFitRigidMeshTransform(tetrahedron, corners)(
      target.map((value) => value + offset),
    );
    rotationNear(distant.rotation, quarter);
  });

  test("preserves dimensions through contraction, degeneracy, and reflection", () => {
    const symmetric = [1, 0, 0, -1, 0, 0, 0, 2, 0, 0, -2, 0, 0, 0, 3, 0, 0, -3];
    for (const scale of [0, 0.5]) {
      const expected = symmetric.map((value) => value * scale);
      transformed(symmetric, expected).forEach((value, index) => near(value, symmetric[index]!));
    }
    for (const rank of [1, 2, 3]) {
      const reference = tetrahedron.slice(0, rank * 3);
      const shift = reference.map((value, index) => value + index % 3 + 2);
      transformed(reference, shift).forEach((value, index) => near(value, shift[index]!));
    }
    const mirrored = tetrahedron.map((value, index) => index % 3 === 0 ? -value : value);
    assert.ok(transformed(tetrahedron, mirrored).some(
      (value, index) => Math.abs(value - mirrored[index]!) > rounding,
    ));
  });

  test("rejects malformed or overflowing correspondence and ignores unselected vertices", () => {
    const reference = [0, 0, 0, 1, 0, 0];
    const target = [0, 1, 0, 1, 1, 0];
    for (const [before, after, vertices] of [
      [reference, [0, 0, 0], [0, 1]], [[0], [0], [0]],
      [reference, target, []], [reference, target, [0, 0]],
      [reference, target, [-1]], [reference, target, [2]],
      [[-Number.MAX_VALUE, 0, 0, Number.MAX_VALUE, 0, 0, Number.MAX_VALUE, 0, 0], [0, 0, 0, 1, 0, 0, 2, 0, 0], [0, 1, 2]],
    ] satisfies [number[], number[], number[]][])
      assert.throws(() => prepareFitRigidMeshTransform(before, vertices)(after), /Rigid fitting/);
    assert.deepEqual(prepareFitRigidMeshTransform(reference, [0, 1])(target).targetCenter, { x: 0.5, y: 1, z: 0 });
    assert.deepEqual(
      prepareFitRigidMeshTransform([1, 2, 3, 100, 200, 300], [0])(
        [4, 5, 6, 400, 500, 600],
      ).targetCenter,
      { x: 4, y: 5, z: 6 },
    );
  });
  test("derives the least-squares residual for an asymmetric reflected fixture and checks the returned transform", () => {
    // Reference points are a chiral tetrahedron with diagonal centred covariance
    // (variance 4a^2, 4b^2, 4c^2 for a=1, b=2, c=3) and zero centroid.
    const reference: number[] = [1, 2, 3, 1, -2, -3, -1, 2, -3, -1, -2, 3];
    const reflected: number[] = reference.map((value, index): number => (index % 3 === 0 ? -value : value));
    const fit = prepareFitRigidMeshTransform(reference, corners)(reflected);
    // Horn's matrix is diag(-4, 16, 36); its largest eigenvector is (1,0,0,0),
    // so the unique best proper rotation is the identity and the translation is zero.
    const q = fit.rotation;
    assert.ok(Math.abs(q.x) <= 1e-12 && Math.abs(q.y) <= 1e-12 && Math.abs(q.z) <= 1e-12, JSON.stringify(q));
    assert.ok(Math.abs(Math.abs(q.w) - 1) <= 1e-12);
    assert.ok(Math.abs(fit.referenceCenter.x) <= 1e-12 && Math.abs(fit.targetCenter.x) <= 1e-12);
    // Independent least-squares residual: identity maps each point to itself while the
    // reflected target differs by -2x, so SSE = sum (2x)^2 = 4 * sum x^2 = 16 and max = 2.
    let sse: number = 0;
    let maxError: number = 0;
    const mapped = transformed(reference, reflected);
    for (let i = 0; i < mapped.length; ++i) {
      const error = Math.abs(mapped[i]! - reflected[i]!);
      sse += error * error;
      maxError = Math.max(maxError, error);
    }
    assert.ok(Math.abs(sse - 16) <= 1e-9, `sse ${sse}`);
    assert.ok(Math.abs(maxError - 2) <= 1e-9, `max ${maxError}`);
  });

  test("fits an off-diagonal reflected tetrahedron with proper quaternion norm and determinant", () => {
    const reference: number[] = [0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 3];
    const reflected: number[] = reference.map((value, index): number => (index % 3 === 0 ? -value : value));
    const fit = prepareFitRigidMeshTransform(reference, corners)(reflected);
    const q = fit.rotation;
    assert.ok(Math.abs(q.x * q.x + q.y * q.y + q.z * q.z + q.w * q.w - 1) <= 1e-12);
    const xx = q.x * q.x, yy = q.y * q.y, zz = q.z * q.z;
    const xy = q.x * q.y, xz = q.x * q.z, yz = q.y * q.z;
    const wx = q.w * q.x, wy = q.w * q.y, wz = q.w * q.z;
    const r = [
      1 - 2 * (yy + zz), 2 * (xy - wz), 2 * (xz + wy),
      2 * (xy + wz), 1 - 2 * (xx + zz), 2 * (yz - wx),
      2 * (xz - wy), 2 * (yz + wx), 1 - 2 * (xx + yy),
    ];
    const det = r[0]! * (r[4]! * r[8]! - r[5]! * r[7]!) -
      r[1]! * (r[3]! * r[8]! - r[5]! * r[6]!) +
      r[2]! * (r[3]! * r[7]! - r[4]! * r[6]!);
    assert.ok(Math.abs(det - 1) <= 1e-9, `determinant ${det}`);
    const mapped = transformed(reference, reflected);
    let residual = 0;
    for (let i = 0; i < mapped.length; ++i) residual = Math.max(residual, Math.abs(mapped[i]! - reflected[i]!));
    assert.ok(residual > 1e-6, `residual ${residual}`);
  });

  test("recovers an optimal nonidentity quarter-turn with unit quaternion and zero residual", () => {
    const reference: number[] = [0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 3];
    const target: number[] = [4, 5, 6, 4, 6, 6, 2, 5, 6, 4, 5, 9];
    const fit = prepareFitRigidMeshTransform(reference, corners)(target);
    rotationNear(fit.rotation, { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 });
    const q = fit.rotation;
    assert.ok(Math.abs(q.x * q.x + q.y * q.y + q.z * q.z + q.w * q.w - 1) <= 1e-12);
    assert.ok(Math.abs(fit.targetCenter.x - 3.5) <= 1e-12 && Math.abs(fit.targetCenter.y - 5.25) <= 1e-12 && Math.abs(fit.targetCenter.z - 6.75) <= 1e-12);
    const mapped = transformed(reference, target);
    for (let i = 0; i < mapped.length; ++i)
      assert.ok(Math.abs(mapped[i]! - target[i]!) <= 1e-12, `residual at ${i}: ${mapped[i]} vs ${target[i]}`);
  });
});

function transformed(reference: number[], target: number[]): number[] {
  const vertices = Array.from({ length: reference.length / 3 }, (_, index) => index);
  const fit = prepareFitRigidMeshTransform(reference, vertices)(target);
  const { referenceCenter: from, targetCenter: to } = fit;
  return vertices.flatMap((index) => {
    const at = 3 * index;
    const turned = rotateVector(fit.rotation, {
      x: reference[at]! - from.x, y: reference[at + 1]! - from.y, z: reference[at + 2]! - from.z,
    });
    return [turned.x + to.x, turned.y + to.y, turned.z + to.z];
  });
}

function rotationNear(actual: IAutoMovieQuaternion, expected: IAutoMovieQuaternion): void {
  const dot = actual.x * expected.x + actual.y * expected.y +
    actual.z * expected.z + actual.w * expected.w;
  for (const key of ["x", "y", "z", "w"] as const)
    near(actual[key] * Math.sign(dot), expected[key]);
}

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= rounding, `Expected ${actual} within ${rounding} of ${expected}.`);
}
