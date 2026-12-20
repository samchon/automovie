import { nclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsSpatialPath as Path } from "./AutoMovieKinematicsSpatialPath";
import type { IAutoMovieKinematicsPath } from "./IAutoMovieKinematicsPath";

const a: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const b: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const c: IAutoMovieVector3 = { x: 3, y: 0, z: 1 };
const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

test("straight spans use metres and outgoing tangents at corners", () => {
  const path: IAutoMovieKinematicsPath | null = Path.prepare({
    points: [a, b, c], join: "straight", tilt: [90, 0, 0],
  });
  assert.ok(path && nclose(path.length, 4, 0));
  assert.ok(nclose(Q.rotateVector(path.at(0).rotation, up).x, -1));
  assert.ok(nclose(Q.rotateVector(path.at(1).rotation, b).x, 1));
  assert.ok(nclose(path.at(2).position.x, 1));
  assert.deepEqual(path.at(5).position, c);
  assert.deepEqual(path.at(-1).position, a);
  assert.equal(Path.prepare({ points: [a, a] }), null);
  assert.equal(Path.prepare({ points: [a, up] }), null);
  assert.equal(Path.prepare({ points: [a, b], tilt: [0] }), null);
});

// TinySpline bb3b02cd test/c/rmf.c:14-72 checks orthogonality and position.
// Include non-coplanar points to exercise closed transport as well.
test("a closed smooth path has no jump at its seam or dependence on read order", () => {
  const path: IAutoMovieKinematicsPath | null = Path.prepare({
    points: [a, b, c, { x: 1, y: 2, z: 0 }], closed: true,
  });
  assert.ok(path);
  const start: IAutoMovieRigidTransform = path.at(0);
  const middle: IAutoMovieRigidTransform = path.at(path.length / 2);
  assert.ok(nclose(V.dot(Q.rotateVector(middle.rotation, up), Q.rotateVector(middle.rotation, b)), 0));
  assert.deepEqual(start, path.at(path.length));
  assert.deepEqual(middle, path.at(path.length / 2));
  const near: IAutoMovieRigidTransform = path.at(path.length * (1 - Number.EPSILON));
  assert.ok(nclose(Math.abs(Q.dot(start.rotation, near.rotation)), 1));
  assert.ok(nclose(V.distance(start.position, near.position), 0));
});
