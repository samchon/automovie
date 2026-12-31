import type { AutoMovieQuaternionTuple, AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometrySolidQuaternion } from "./AutoMovieGeometrySolidQuaternion";
import { AutoMovieGeometrySolidVector } from "./AutoMovieGeometrySolidVector";
import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";

test("tuple operations match record rotations bitwise with one read per component", () => {
  for (const n of [8, 16]) {
    let reads: number = 0;
    function watch<T extends AutoMovieVector3Tuple | AutoMovieQuaternionTuple>(tuple: T): T {
      tuple.forEach((value: number, i: number) => Object.defineProperty(tuple, i, {
        get(): number { ++reads; return value; },
      }));
      return tuple;
    }
    for (let i: number = 0; i < n; ++i) {
      const scale: number = [1e-200, 1, 1e200, 0][i % 4]!;
      const axis: AutoMovieVector3Tuple = [scale, -scale, 2 * scale];
      const degrees: number = i * 30 - 45;
      const r = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: scale, y: -scale, z: 2 * scale })(degrees);
      const p = AutoMovieGeometrySolidQuaternion.fromAxisAngle(watch(axis), degrees);
      assert.deepEqual(p, [r.x, r.y, r.z, r.w]);
      const s = { x: 0, y: 1, z: 0, w: 0 };
      const product = AutoMovieGeometryQuaternion.multiply(r, s);
      const q: AutoMovieQuaternionTuple = watch([0, 1, 0, 0]);
      const actual = AutoMovieGeometrySolidQuaternion.multiply(watch(p), q);
      assert.deepEqual(actual, [product.x, product.y, product.z, product.w]);
      const vector: AutoMovieVector3Tuple = watch([Number.MAX_VALUE, Number.MIN_VALUE, -3]);
      const rotated = AutoMovieGeometryQuaternion.rotateVector(product, { x: Number.MAX_VALUE, y: Number.MIN_VALUE, z: -3 });
      assert.deepEqual(AutoMovieGeometrySolidQuaternion.rotate(watch(actual), vector), [rotated.x, rotated.y, rotated.z]);
    }
    assert.equal(reads, 18 * n);
  }
});

const AXES: readonly AutoMovieVector3Tuple[] = [[1, 0, 0], [0, 0, -1], [1, -2, 2], [0.3, 4, -0.2]];

test("a turn about an axis is that of Rodrigues' formula, whatever the length of the axis", (): void => {
  const v: AutoMovieVector3Tuple = [0.4, -1.2, 0.7];
  for (const axis of AXES)
    for (const degrees of [-170, -30, 0, 45, 90, 180]) {
      const turned: AutoMovieVector3Tuple = AutoMovieGeometrySolidQuaternion.rotate(AutoMovieGeometrySolidQuaternion.fromAxisAngle(axis, degrees), v);
      assert.ok(AutoMovieGeometrySolidVector.distance(turned, AutoMovieGeometrySolidVector.rotate(v, AutoMovieGeometrySolidVector.unit(axis)!, degrees * Math.PI / 180)) < 1e-14);
    }
});

test("the right operand of a product acts first", (): void => {
  const v: AutoMovieVector3Tuple = [0.4, -1.2, 0.7];
  const [p, q]: [AutoMovieQuaternionTuple, AutoMovieQuaternionTuple] = [AutoMovieGeometrySolidQuaternion.fromAxisAngle(AXES[2]!, 70), AutoMovieGeometrySolidQuaternion.fromAxisAngle(AXES[3]!, -40)];
  assert.ok(AutoMovieGeometrySolidVector.distance(AutoMovieGeometrySolidQuaternion.rotate(AutoMovieGeometrySolidQuaternion.multiply(p, q), v), AutoMovieGeometrySolidQuaternion.rotate(p, AutoMovieGeometrySolidQuaternion.rotate(q, v))) < 1e-14);
  assert.ok(AutoMovieGeometrySolidVector.distance(AutoMovieGeometrySolidQuaternion.rotate(AutoMovieGeometrySolidQuaternion.multiply(q, p), v), AutoMovieGeometrySolidQuaternion.rotate(p, AutoMovieGeometrySolidQuaternion.rotate(q, v))) > 0.1);
});

test("handles zero axis, extreme axis scales, large vectors, inverse products and non-mutation", (): void => {
  assert.deepEqual(AutoMovieGeometrySolidQuaternion.fromAxisAngle([0, 0, 0], 90), [0, 0, 0, 1]);

  for (const scale of [1e-200, 1, 1e200]) {
    const axis: AutoMovieVector3Tuple = [3 * scale, -4 * scale, 12 * scale];
    const axisBefore: AutoMovieVector3Tuple = [...axis];
    const q: AutoMovieQuaternionTuple = AutoMovieGeometrySolidQuaternion.fromAxisAngle(axis, 90);
    assert.deepEqual(axis, axisBefore);
    const norm: number = Math.sqrt(
      q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3],
    );
    assert.ok(Math.abs(norm - 1) <= 1e-14);

    const inv: AutoMovieQuaternionTuple = [-q[0], -q[1], -q[2], q[3]];
    const id: AutoMovieQuaternionTuple = AutoMovieGeometrySolidQuaternion.multiply(q, inv);
    assert.ok(Math.abs(id[0]) <= 1e-14);
    assert.ok(Math.abs(id[1]) <= 1e-14);
    assert.ok(Math.abs(id[2]) <= 1e-14);
    assert.ok(Math.abs(id[3] - 1) <= 1e-14);
  }

  const quarterZ: AutoMovieQuaternionTuple = AutoMovieGeometrySolidQuaternion.fromAxisAngle([0, 0, 1], 90);
  const huge: AutoMovieVector3Tuple = [1e307, 0, 1e-320];
  const turnedHuge: AutoMovieVector3Tuple = AutoMovieGeometrySolidQuaternion.rotate(quarterZ, huge);
  assert.ok(Math.abs(turnedHuge[0]) <= 1e292);
  assert.ok(Math.abs(turnedHuge[1] - 1e307) <= 1e292);
  assert.equal(turnedHuge[2], 1e-320);
});
