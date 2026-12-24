import { nclose } from "@automovie/config";
import * as Q from "../internal/rotation/quaternion";
import * as V from "../internal/vectors/vector3";
import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometrySpatialPath as Path } from "./AutoMovieGeometrySpatialPath";
import type { IAutoMovieGeometryPath } from "./IAutoMovieGeometryPath";

const a: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const b: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const c: IAutoMovieVector3 = { x: 3, y: 0, z: 1 };
const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

test("straight spans use metres and outgoing tangents at corners", () => {
  const path: IAutoMovieGeometryPath | null = Path.prepare({
    points: [a, b, c], join: "straight", tilt: [90, 0, 0],
  });
  assert.ok(path && nclose(path.length, 4, 0));
  assert.ok(nclose(Q.rotateVector(path.at(0).rotation, up).x, -1, 1e-6));
  assert.ok(nclose(Q.rotateVector(path.at(1).rotation, b).x, 1, 1e-6));
  assert.ok(nclose(path.at(2).position.x, 1, 1e-6));
  assert.deepEqual(path.at(5).position, c);
  assert.deepEqual(path.at(-1).position, a);
  assert.equal(Path.prepare({ points: [a, a] }), null);
  assert.equal(Path.prepare({ points: [a, up], up }), null);
  assert.equal(Path.prepare({ points: [a, b], tilt: [0] }), null);
});

test("a path without a declared guide begins in any direction", () => {
  for (const end of [
    up, V.scale(up, -1), { x: 1e-9, y: 1, z: 0 }, { x: 0, y: 1, z: -1e-9 }, { x: 0.4, y: 1, z: 0.3 }, b, c,
  ]) {
    const path: IAutoMovieGeometryPath | null = Path.prepare({ points: [a, end] });
    assert.ok(path);
    const { rotation } = path.at(0);
    assert.ok(V.distance(Q.rotateVector(rotation, b), V.normalize(end)) <= 1e-12);
    assert.ok(nclose(Q.dot(rotation, rotation), 1, 1e-6));
  }
  // A lift that starts straight up and one that leans by a hair turn alike.
  const straight = Path.prepare({ points: [a, up] })!.at(0).rotation;
  const leaning = Path.prepare({ points: [a, { x: 1e-9, y: 1, z: -1e-9 }] })!.at(0).rotation;
  assert.ok(Math.abs(Math.abs(Q.dot(straight, leaning)) - 1) <= 1e-12);
});

// TinySpline bb3b02cd test/c/rmf.c:14-72 checks orthogonality and position.
// Include non-coplanar points to exercise closed transport as well.
test("a closed smooth path has no jump at its seam or dependence on read order", () => {
  const path: IAutoMovieGeometryPath | null = Path.prepare({
    points: [a, b, c, { x: 1, y: 2, z: 0 }], closed: true,
  });
  assert.ok(path);
  const start: IAutoMovieRigidTransform = path.at(0);
  const middle: IAutoMovieRigidTransform = path.at(path.length / 2);
  assert.ok(nclose(V.dot(Q.rotateVector(middle.rotation, up), Q.rotateVector(middle.rotation, b)), 0, 1e-6));
  assert.deepEqual(start, path.at(path.length));
  assert.deepEqual(middle, path.at(path.length / 2));
  const near: IAutoMovieRigidTransform = path.at(path.length * (1 - Number.EPSILON));
  assert.ok(nclose(Math.abs(Q.dot(start.rotation, near.rotation)), 1, 1e-6));
  assert.ok(nclose(V.distance(start.position, near.position), 0, 1e-6));
});

test("the chords of a span follow its curve within a millimetre, and a straight span has one", () => {
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  function span(quadratic: IAutoMovieVector3, cubic: IAutoMovieVector3) {
    const linear: IAutoMovieVector3 = { x: 40, y: 0, z: 0 };
    return { a: zero, b: V.add(V.add(linear, quadratic), cubic), linear, quadratic, cubic, tilt: 0, endTilt: 0 };
  }
  assert.deepEqual(Path.arcParameters(span(zero, zero)), [0, 1]);
  for (const [quadratic, cubic] of [
    [{ x: 0, y: 0, z: 30 }, zero], [zero, { x: 0, y: 20, z: 0 }], [{ x: 0, y: 0, z: 30 }, { x: 0, y: 0, z: -20 }],
  ] as const) {
    const course = span(quadratic, cubic);
    const at = (t: number): IAutoMovieVector3 =>
      V.scale(V.add(course.linear, V.scale(V.add(quadratic, V.scale(cubic, t)), t)), t);
    const knots: readonly number[] = Path.arcParameters(course)!;
    assert.deepEqual([knots[0], knots.at(-1)], [0, 1]);
    for (let i: number = 1; i < knots.length; ++i) {
      const low: number = knots[i - 1]!;
      const high: number = knots[i]!;
      assert.ok(high > low);
      const chord: IAutoMovieVector3 = V.scale(V.add(at(low), at(high)), 0.5);
      assert.ok(V.distance(at((low + high) / 2), chord) <= 1e-3 * (1 + 1e-9));
    }
  }
});
