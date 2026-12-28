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

test("a path that turns back on itself keeps its upper side, smooth or straight, open or closed", () => {
  const read = (path: IAutoMovieGeometryPath, distance: number, z: number, along: number): void => {
    const { position, rotation } = path.at(distance);
    assert.ok(V.distance(position, { x: 0, y: 0, z }) <= 1e-9);
    assert.ok(V.distance(Q.rotateVector(rotation, up), up) <= 1e-9);
    assert.ok(V.distance(Q.rotateVector(rotation, b), { x: 0, y: 0, z: along }) <= 1e-9);
  };
  for (const join of ["smooth", "straight"] as const) {
    const there = Path.prepare({ points: [a, { x: 0, y: 0, z: 2 }, b], join })!;
    assert.ok(nclose(there.length, 3, 1e-9));
    read(there, 0, 0, 1);
    read(there, 2, 2, -1);
    read(there, 3, 1, -1);
    const shuttle = Path.prepare({ points: [a, { x: 0, y: 0, z: 2 }], join, closed: true })!;
    assert.ok(nclose(shuttle.length, 4, 1e-9));
    read(shuttle, 0, 0, 1);
    read(shuttle, 2, 2, -1);
    read(shuttle, 4, 0, 1);
  }
  // The way runs along X here, about which a half turn would lay it upside down.
  const across = Path.prepare({ points: [a, { x: 2, y: 0, z: 0 }, a], join: "straight" })!;
  assert.ok(V.distance(Q.rotateVector(across.at(3).rotation, up), up) <= 1e-9);
});

test("a point stated twice adds no way and may change the tilt at its place", () => {
  const once = Path.prepare({ points: [a, b, c], closed: true })!;
  const twice = Path.prepare({ points: [a, b, b, c, a], closed: true })!;
  assert.equal(twice.length, once.length);
  for (const share of [0, 0.3, 0.8]) assert.deepEqual(twice.at(share * twice.length), once.at(share * once.length));
  const banked = Path.prepare({
    points: [a, b, b, { x: 0, y: 0, z: 2 }], tilt: [0, 0, 90, 90], join: "straight",
  })!;
  assert.ok(nclose(Q.rotateVector(banked.at(0.5).rotation, up).y, 1, 1e-6));
  assert.ok(nclose(Q.rotateVector(banked.at(1.5).rotation, up).x, -1, 1e-6));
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
    // Endpoint second derivatives bound these cubics by 60, 120 and
    // 60 metres respectively. Uniform n chords need ceil(sqrt(bend / 0.008)).
    const bend: number = cubic.y === 20 ? 120 : 60;
    const uniformCount: number = Math.ceil(Math.sqrt(bend / 0.008));
    assert.ok(knots.length - 1 <= uniformCount);
    // Varying-curvature cubics march adaptively and use strictly fewer chords than uniform.
    if (cubic.y === 20)
      assert.ok(knots.length - 1 <= 90, `expected <= 90 adaptive chords (vs ${uniformCount} uniform), got ${knots.length - 1}`);
    if (cubic.z === -20)
      assert.ok(knots.length - 1 <= 68, `expected <= 68 adaptive chords (vs ${uniformCount} uniform), got ${knots.length - 1}`);
    assert.deepEqual([knots[0], knots.at(-1)], [0, 1]);
    for (let i: number = 1; i < knots.length; ++i) {
      const low: number = knots[i - 1]!;
      const high: number = knots[i]!;
      assert.ok(high > low);
      const chord: IAutoMovieVector3 = V.scale(V.add(at(low), at(high)), 0.5);
      assert.ok(V.distance(at((low + high) / 2), chord) <= 1e-3 * (1 + 1e-9));
    }
  }

  // Policy unit experiment: explicit 0.5% local-extent chord tolerance cuts chord count sharply
  // while bounding position error <= 0.5% inclusive with nonzero approximation.
  const cubicSpan = span(zero, { x: 0, y: 20, z: 0 });
  const spanExtent: number = V.distance(cubicSpan.a, cubicSpan.b);
  const policyDev: number = 0.005 * spanExtent;
  const atCubic = (t: number): IAutoMovieVector3 =>
    V.scale(V.add(cubicSpan.linear, V.scale(V.scale({ x: 0, y: 20, z: 0 }, t), t)), t);
  const policyKnots: readonly number[] = Path.arcParameters(cubicSpan, policyDev)!;
  const fineKnots: readonly number[] = Path.arcParameters(cubicSpan, 1e-3)!;
  let worstErr: number = 0;
  for (let i: number = 1; i < policyKnots.length; ++i) {
    const low: number = policyKnots[i - 1]!;
    const high: number = policyKnots[i]!;
    const chord: IAutoMovieVector3 = V.scale(V.add(atCubic(low), atCubic(high)), 0.5);
    const err: number = V.distance(atCubic(0.5 * (low + high)), chord);
    if (err > worstErr) worstErr = err;
  }
  const passesCurvePolicy = (err: number): boolean => err <= 0.005 * spanExtent;
  assert.equal(passesCurvePolicy(0.005 * spanExtent), true);
  assert.equal(passesCurvePolicy(0.0051 * spanExtent), false);
  assert.ok(passesCurvePolicy(worstErr), `worst chord err ${worstErr} exceeded 0.5% extent ${policyDev}`);
  assert.ok(worstErr > 1e-3, `expected nonzero approximation > 1 mm, got ${worstErr}`);
  assert.ok(
    policyKnots.length < fineKnots.length / 4,
    `expected >4x fewer chords at 0.5% extent (${policyKnots.length - 1} vs ${fineKnots.length - 1})`,
  );
});
