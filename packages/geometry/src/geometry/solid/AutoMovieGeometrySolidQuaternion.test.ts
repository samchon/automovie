import type { AutoMovieQuaternionTuple, AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometrySolidQuaternion as Q } from "./AutoMovieGeometrySolidQuaternion";
import { AutoMovieGeometrySolidVector as V } from "./AutoMovieGeometrySolidVector";

const AXES: readonly AutoMovieVector3Tuple[] = [[1, 0, 0], [0, 0, -1], [1, -2, 2], [0.3, 4, -0.2]];

test("a turn about an axis is that of Rodrigues' formula, whatever the length of the axis", (): void => {
  const v: AutoMovieVector3Tuple = [0.4, -1.2, 0.7];
  for (const axis of AXES)
    for (const degrees of [-170, -30, 0, 45, 90, 180]) {
      const turned: AutoMovieVector3Tuple = Q.rotate(Q.fromAxisAngle(axis, degrees), v);
      assert.ok(V.distance(turned, V.rotate(v, V.unit(axis)!, degrees * Math.PI / 180)) < 1e-14);
    }
});

test("the right operand of a product acts first", (): void => {
  const v: AutoMovieVector3Tuple = [0.4, -1.2, 0.7];
  const [p, q]: [AutoMovieQuaternionTuple, AutoMovieQuaternionTuple] = [Q.fromAxisAngle(AXES[2]!, 70), Q.fromAxisAngle(AXES[3]!, -40)];
  assert.ok(V.distance(Q.rotate(Q.multiply(p, q), v), Q.rotate(p, Q.rotate(q, v))) < 1e-14);
  assert.ok(V.distance(Q.rotate(Q.multiply(q, p), v), Q.rotate(p, Q.rotate(q, v))) > 0.1);
});

test("handles zero axis, extreme axis scales, large vectors, inverse products and non-mutation", (): void => {
  assert.deepEqual(Q.fromAxisAngle([0, 0, 0], 90), [0, 0, 0, 1]);

  for (const scale of [1e-200, 1, 1e200]) {
    const axis: AutoMovieVector3Tuple = [3 * scale, -4 * scale, 12 * scale];
    const axisBefore: AutoMovieVector3Tuple = [...axis];
    const q: AutoMovieQuaternionTuple = Q.fromAxisAngle(axis, 90);
    assert.deepEqual(axis, axisBefore);
    const norm: number = Math.sqrt(
      q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3],
    );
    assert.ok(Math.abs(norm - 1) <= 1e-14);

    const inv: AutoMovieQuaternionTuple = [-q[0], -q[1], -q[2], q[3]];
    const id: AutoMovieQuaternionTuple = Q.multiply(q, inv);
    assert.ok(Math.abs(id[0]) <= 1e-14);
    assert.ok(Math.abs(id[1]) <= 1e-14);
    assert.ok(Math.abs(id[2]) <= 1e-14);
    assert.ok(Math.abs(id[3] - 1) <= 1e-14);
  }

  const quarterZ: AutoMovieQuaternionTuple = Q.fromAxisAngle([0, 0, 1], 90);
  const huge: AutoMovieVector3Tuple = [1e307, 0, 1e-320];
  const turnedHuge: AutoMovieVector3Tuple = Q.rotate(quarterZ, huge);
  assert.ok(Math.abs(turnedHuge[0]) <= 1e292);
  assert.ok(Math.abs(turnedHuge[1] - 1e307) <= 1e292);
  assert.equal(turnedHuge[2], 1e-320);
});
