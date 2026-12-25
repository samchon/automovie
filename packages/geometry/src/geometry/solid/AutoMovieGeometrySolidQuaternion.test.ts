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
