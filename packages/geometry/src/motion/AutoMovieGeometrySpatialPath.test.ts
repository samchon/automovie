import { nclose } from "@automovie/config";
import * as Q from "../internal/rotation/quaternion";
import * as V from "../internal/vectors/vector3";
import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometrySpatialPath } from "./AutoMovieGeometrySpatialPath";
import type { IAutoMovieGeometryPath } from "./IAutoMovieGeometryPath";

const a: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const b: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const c: IAutoMovieVector3 = { x: 3, y: 0, z: 1 };
const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

test("straight spans use metres and outgoing tangents at corners", () => {
  const path: IAutoMovieGeometryPath | null = AutoMovieGeometrySpatialPath.prepare({
    points: [a, b, c], join: "straight", tilt: [90, 0, 0],
  });
  assert.ok(path && nclose(path.length, 4, 0));
  // Route distance control: a 3-4-5 turn followed by a 12 m rise is 5 + 12 = 17 m.
  const route: IAutoMovieGeometryPath | null = AutoMovieGeometrySpatialPath.prepare({
    points: [{ x: 0, y: 0, z: 0 }, { x: 3, y: 4, z: 0 }, { x: 3, y: 4, z: 12 }], join: "straight",
  });
  assert.ok(route && nclose(route.length, 17, 1e-12), `route length ${route?.length}`);
  assert.deepEqual(route.at(5).position, { x: 3, y: 4, z: 0 });
  assert.deepEqual(route.at(17).position, { x: 3, y: 4, z: 12 });
  assert.ok(nclose(Q.rotateVector(path.at(0).rotation, up).x, -1, 1e-6));
  assert.ok(nclose(Q.rotateVector(path.at(1).rotation, b).x, 1, 1e-6));
  assert.ok(nclose(path.at(2).position.x, 1, 1e-6));
  assert.deepEqual(path.at(5).position, c);
  assert.deepEqual(path.at(-1).position, a);
  assert.equal(AutoMovieGeometrySpatialPath.prepare({ points: [a, a] }), null);
  assert.equal(AutoMovieGeometrySpatialPath.prepare({ points: [a, up], up }), null);
  assert.equal(AutoMovieGeometrySpatialPath.prepare({ points: [a, b], tilt: [0] }), null);
});

test("a path that turns back on itself keeps its upper side, smooth or straight, open or closed", () => {
  const read = (path: IAutoMovieGeometryPath, distance: number, z: number, along: number): void => {
    const { position, rotation } = path.at(distance);
    assert.ok(V.distance(position, { x: 0, y: 0, z }) <= 1e-9);
    assert.ok(V.distance(Q.rotateVector(rotation, up), up) <= 1e-9);
    assert.ok(V.distance(Q.rotateVector(rotation, b), { x: 0, y: 0, z: along }) <= 1e-9);
  };
  for (const join of ["smooth", "straight"] as const) {
    const there = AutoMovieGeometrySpatialPath.prepare({ points: [a, { x: 0, y: 0, z: 2 }, b], join })!;
    assert.ok(nclose(there.length, 3, 1e-9));
    read(there, 0, 0, 1);
    read(there, 2, 2, -1);
    read(there, 3, 1, -1);
    const shuttle = AutoMovieGeometrySpatialPath.prepare({ points: [a, { x: 0, y: 0, z: 2 }], join, closed: true })!;
    assert.ok(nclose(shuttle.length, 4, 1e-9));
    read(shuttle, 0, 0, 1);
    read(shuttle, 2, 2, -1);
    read(shuttle, 4, 0, 1);
  }
  // The way runs along X here, about which a half turn would lay it upside down.
  const across = AutoMovieGeometrySpatialPath.prepare({ points: [a, { x: 2, y: 0, z: 0 }, a], join: "straight" })!;
  assert.ok(V.distance(Q.rotateVector(across.at(3).rotation, up), up) <= 1e-9);
});

test("a point stated twice adds no way and may change the tilt at its place", () => {
  const once = AutoMovieGeometrySpatialPath.prepare({ points: [a, b, c], closed: true })!;
  const twice = AutoMovieGeometrySpatialPath.prepare({ points: [a, b, b, c, a], closed: true })!;
  assert.equal(twice.length, once.length);
  for (const share of [0, 0.3, 0.8]) assert.deepEqual(twice.at(share * twice.length), once.at(share * once.length));
  const banked = AutoMovieGeometrySpatialPath.prepare({
    points: [a, b, b, { x: 0, y: 0, z: 2 }], tilt: [0, 0, 90, 90], join: "straight",
  })!;
  assert.ok(nclose(Q.rotateVector(banked.at(0.5).rotation, up).y, 1, 1e-6));
  assert.ok(nclose(Q.rotateVector(banked.at(1.5).rotation, up).x, -1, 1e-6));
});

test("a path without a declared guide begins in any direction", () => {
  for (const end of [
    up, V.scale(up, -1), { x: 1e-9, y: 1, z: 0 }, { x: 0, y: 1, z: -1e-9 }, { x: 0.4, y: 1, z: 0.3 }, b, c,
  ]) {
    const path: IAutoMovieGeometryPath | null = AutoMovieGeometrySpatialPath.prepare({ points: [a, end] });
    assert.ok(path);
    const { rotation } = path.at(0);
    assert.ok(V.distance(Q.rotateVector(rotation, b), V.normalize(end)) <= 1e-12);
    assert.ok(nclose(Q.dot(rotation, rotation), 1, 1e-6));
  }
  // A lift that starts straight up and one that leans by a hair turn alike.
  const straight = AutoMovieGeometrySpatialPath.prepare({ points: [a, up] })!.at(0).rotation;
  const leaning = AutoMovieGeometrySpatialPath.prepare({ points: [a, { x: 1e-9, y: 1, z: -1e-9 }] })!.at(0).rotation;
  assert.ok(Math.abs(Math.abs(Q.dot(straight, leaning)) - 1) <= 1e-12);
});

// TinySpline bb3b02cd test/c/rmf.c:14-72 checks orthogonality and position.
// Include non-coplanar points to exercise closed transport as well.
test("a closed smooth path has no jump at its seam or dependence on read order", () => {
  const path: IAutoMovieGeometryPath | null = AutoMovieGeometrySpatialPath.prepare({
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
  assert.deepEqual(AutoMovieGeometrySpatialPath.arcParameters(span(zero, zero)), [0, 1]);
  for (const [quadratic, cubic] of [
    [{ x: 0, y: 0, z: 30 }, zero], [zero, { x: 0, y: 20, z: 0 }], [{ x: 0, y: 0, z: 30 }, { x: 0, y: 0, z: -20 }],
  ] as const) {
    const course = span(quadratic, cubic);
    const at = (t: number): IAutoMovieVector3 =>
      V.scale(V.add(course.linear, V.scale(V.add(quadratic, V.scale(cubic, t)), t)), t);
    const knots: readonly number[] = AutoMovieGeometrySpatialPath.arcParameters(course)!;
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
      // Sample interior points (quarter, midpoint, three-quarters), not only the midpoint.
      for (const share of [0.25, 0.5, 0.75] as const) {
        const chord: IAutoMovieVector3 = V.add(
          V.scale(at(low), 1 - share),
          V.scale(at(high), share),
        );
        assert.ok(V.distance(at(low + share * (high - low)), chord) <= 1e-3 * (1 + 1e-9));
      }
    }
    // Time-reversal symmetry: reversing a span produces exact mirrored knots 1 - knots[n - i].
    const revLinear: IAutoMovieVector3 = V.scale(
      V.add(course.linear, V.add(V.scale(quadratic, 2), V.scale(cubic, 3))),
      -1,
    );
    const revQuad: IAutoMovieVector3 = V.add(quadratic, V.scale(cubic, 3));
    const revCubic: IAutoMovieVector3 = V.scale(cubic, -1);
    const revKnots: readonly number[] = AutoMovieGeometrySpatialPath.arcParameters({
      a: course.b,
      b: course.a,
      linear: revLinear,
      quadratic: revQuad,
      cubic: revCubic,
      tilt: 0,
      endTilt: 0,
    })!;
    assert.equal(revKnots.length, knots.length);
    for (let i: number = 0; i < knots.length; ++i) {
      assert.ok(
        Math.abs(revKnots[i]! - (1 - knots[knots.length - 1 - i]!)) <= 1e-15,
        `asymmetric knot ${i}: ${revKnots[i]} vs ${1 - knots[knots.length - 1 - i]!}`,
      );
    }
  }

  // Scale safety: tiny 1e-200 and huge 1e200 curvatures must not underflow/overflow into 1 chord.
  const tinySpan = span({ x: 0, y: 1e-200, z: 0 }, zero);
  const tinyKnots: readonly number[] = AutoMovieGeometrySpatialPath.arcParameters(tinySpan, 1e-203)!;
  assert.equal(tinyKnots.length - 1, 16, `expected 16 chords on 1e-200 span, got ${tinyKnots.length - 1}`);
  const tinyStep: number = tinyKnots[1]! - tinyKnots[0]!;
  assert.ok(0.25 * tinyStep * tinyStep * 1e-200 <= 1e-203 * (1 + 1e-9));
  const hugeSpan = span({ x: 0, y: 1e200, z: 0 }, zero);
  const hugeKnots: readonly number[] = AutoMovieGeometrySpatialPath.arcParameters(hugeSpan, 1e197)!;
  assert.equal(hugeKnots.length - 1, 16, `expected 16 chords on 1e200 span, got ${hugeKnots.length - 1}`);

  // Policy unit experiment: explicit 0.5% local-extent chord tolerance cuts chord count sharply
  // while bounding actual measured chord position error <= 0.5% inclusive with nonzero approximation.
  const cubicSpan = span(zero, { x: 0, y: 20, z: 0 });
  const spanExtent: number = V.distance(cubicSpan.a, cubicSpan.b);
  const policyDev: number = 0.005 * spanExtent;
  const atCubic = (t: number): IAutoMovieVector3 =>
    V.scale(V.add(cubicSpan.linear, V.scale(V.scale({ x: 0, y: 20, z: 0 }, t), t)), t);
  const policyKnots: readonly number[] = AutoMovieGeometrySpatialPath.arcParameters(cubicSpan, policyDev)!;
  const fineKnots: readonly number[] = AutoMovieGeometrySpatialPath.arcParameters(cubicSpan, 1e-3)!;
  let worstErr: number = 0;
  for (let i: number = 1; i < policyKnots.length; ++i) {
    const low: number = policyKnots[i - 1]!;
    const high: number = policyKnots[i]!;
    for (const share of [0.25, 0.5, 0.75] as const) {
      const chord: IAutoMovieVector3 = V.add(
        V.scale(atCubic(low), 1 - share),
        V.scale(atCubic(high), share),
      );
      const err: number = V.distance(atCubic(low + share * (high - low)), chord);
      if (err > worstErr) worstErr = err;
    }
  }
  assert.ok(worstErr <= 0.005 * spanExtent, `worst chord err ${worstErr} exceeded 0.5% extent ${policyDev}`);
  assert.ok(worstErr > 1e-3, `expected nonzero approximation > 1 mm, got ${worstErr}`);
  assert.ok(
    policyKnots.length < fineKnots.length / 4,
    `expected >4x fewer chords at 0.5% extent (${policyKnots.length - 1} vs ${fineKnots.length - 1})`,
  );
});

test("an analytic quadratic turn derives its chord step bound and the worst midpoint error on both sides", () => {
  // p(t) = (t, 0.25 t^2, 0): p'' = (0, 0.5, 0), so a chord of width h misses by at most 0.5 h^2 / 8 = h^2 / 16.
  const span = {
    a: { x: 0, y: 0, z: 0 },
    b: { x: 1, y: 0.25, z: 0 },
    linear: { x: 1, y: 0, z: 0 },
    quadratic: { x: 0, y: 0.25, z: 0 },
    cubic: { x: 0, y: 0, z: 0 },
    tilt: 0,
    endTilt: 0,
  };
  const at = (t: number) => ({ x: t, y: 0.25 * t * t, z: 0 });
  const tolerance: number = 1e-3;
  const knots = AutoMovieGeometrySpatialPath.arcParameters(span, tolerance)!;
  const expectedSteps: number = Math.ceil(Math.sqrt(0.5 / (8 * tolerance)));
  assert.equal(expectedSteps, 8);
  assert.ok(knots.length - 1 <= expectedSteps, `${knots.length - 1} chords vs ${expectedSteps}`);
  assert.deepEqual([knots[0], knots.at(-1)], [0, 1]);
  const worstOn = (params: readonly number[]): number => {
    let worst: number = 0;
    for (let i = 1; i < params.length; ++i) {
      const low: number = params[i - 1]!;
      const high: number = params[i]!;
      // For a quadratic, the largest chord error is at the midpoint of each span.
      const mid: number = (low + high) / 2;
      const chordY: number = (at(low).y + at(high).y) / 2;
      worst = Math.max(worst, Math.abs(at(mid).y - chordY));
    }
    return worst;
  };
  assert.ok(worstOn(knots) <= tolerance * (1 + 1e-9), `worst ${worstOn(knots)}`);
  // Control: seven uniform chords exceed the tolerance at a midpoint.
  const coarse: number[] = Array.from({ length: 8 }, (_, i) => i / 7);
  assert.ok(worstOn(coarse) > tolerance, `coarse ${worstOn(coarse)}`);
});

test("a reflection-symmetric closed 3D banked loop keeps zero holonomy twist on its level boarding span", () => {
  // Exact 3D climbing and banked track geometry of environment-ride (symmetric across z = 6).
  const ride = AutoMovieGeometrySpatialPath.prepare({
    points: [
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 1, z: 12 },
      { x: 0, y: 1, z: 18 },
      { x: -8, y: 3, z: 26 },
      { x: -16, y: 4, z: 18 },
      { x: -16, y: 4, z: -6 },
      { x: -8, y: 3, z: -14 },
      { x: 0, y: 1, z: -6 },
    ],
    closed: true,
    tilt: [0, 0, 0, -25, -25, -25, -25, 0],
  })!;
  assert.ok(ride);
  // Coincident start/end with positive 3D feature extent.
  assert.deepEqual(ride.at(0), ride.at(ride.length));
  for (const station of [3, 8, 10]) {
    const { position, rotation } = ride.at(station);
    assert.ok(Math.abs(position.x) <= 1e-12 && Math.abs(position.y - 1) <= 1e-12);
    assert.ok(Math.abs(position.z - station) <= 1e-3, `station ${station}: z=${position.z}`);
    assert.ok(
      Math.max(Math.abs(rotation.x), Math.abs(rotation.z)) <= 1e-12,
      `station ${station} leaned: rot=${JSON.stringify(rotation)}`,
    );
  }
  // Independent dense polyline arc-length and continuity check around the full closed loop.
  const samples: number = 400;
  let polylineLength: number = 0;
  let prev = ride.at(0);
  for (let i: number = 1; i <= samples; ++i) {
    const cur = ride.at((ride.length * i) / samples);
    polylineLength += V.distance(prev.position, cur.position);
    assert.ok(nclose(Q.dot(cur.rotation, cur.rotation), 1, 1e-6));
    prev = cur;
  }
  assert.ok(
    Math.abs(polylineLength - ride.length) <= 0.005 * ride.length,
    `integrated length ${polylineLength} vs path.length ${ride.length}`,
  );
});
