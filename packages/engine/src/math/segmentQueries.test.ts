import { AutoMovieEngineMath as MathEngine } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";

describe("segment distance", () => {
  test("measures parallel, skew, crossing and endpoint gaps in metres and squared metres", () => {
    const axis = [point(-1, 0, 0), point(1, 0, 0)] as const;
    for (const [start, end, distance] of [
      [point(-1, 1, 0), point(1, 1, 0), 1],
      [point(0, 3, 1), point(0, 3, -1), 3],
      [point(0, -1, 0), point(0, 1, 0), 0],
      [point(3, 0, 0), point(4, 0, 0), 2],
      [point(0, 2, 0), point(0, 2, 0), 2],
    ] as const) {
      near(MathEngine.segmentSegmentDistance(...axis, start, end), distance, 1e-12);
      near(MathEngine.segmentSegmentDistanceSquared(...axis, start, end), distance ** 2, 1e-12);
    }
  });

  test("returns the closest witnesses at endpoint and micrometre scale", () => {
    const gap = MathEngine.closestPointsBetweenSegments(
      point(0, 0, 0), point(1, 0, 0), point(2, 0, 0), point(3, 0, 0),
    );
    assert.deepEqual(gap.pointA, point(1, 0, 0));
    assert.deepEqual(gap.pointB, point(2, 0, 0));
    near(gap.distance, 1, 1e-12);

    const touching = MathEngine.closestPointsBetweenSegments(
      point(0, 0, 0), point(1, 0, 0), point(0, 0, 0), point(0, 0, 1),
    );
    assert.equal(touching.distance, 0);
    assert.deepEqual(touching.pointA, touching.pointB);

    const crossing = MathEngine.closestPointsBetweenSegments(
      point(-5e-6, 0, 0), point(5e-6, 0, 0),
      point(0, -5e-6, 1e-6), point(0, 5e-6, 1e-6),
    );
    near(crossing.distance, 1e-6, 1e-15);
    near(Math.hypot(crossing.pointA.x, crossing.pointA.y, crossing.pointA.z), 0, 1e-15);
    near(
      Math.hypot(crossing.pointB.x, crossing.pointB.y, crossing.pointB.z - 1e-6),
      0,
      1e-15,
    );
  });

  test("applies a strict distance bound at adjacent values and extreme scales", () => {
    const axis = [point(0, 0, 0), point(1, 0, 0)] as const;
    for (const radius of [2 ** -530, 1, 2 ** 520]) {
      const below = MathEngine.prepareSegmentSegmentDistanceBelow(radius);
      // For a power of two, the spacing below it is half the spacing above.
      for (const [offset, expected] of [
        [radius * (1 - 2 ** -53), true],
        [radius, false],
        [radius * (1 + 2 ** -52), false],
      ] as const)
        assert.equal(below(...axis, point(0, offset, 0), point(1, offset, 0)), expected);
      assert.equal(
        below(...axis, point(0, radius / 2, radius / 2), point(1, radius / 2, radius / 2)),
        true,
      );
    }
    for (const [radius, expected] of [[-1, false], [0, false], [Infinity, true]] as const)
      assert.equal(MathEngine.prepareSegmentSegmentDistanceBelow(radius)(...axis, ...axis), expected);
  });
});

describe("prepared point queries", () => {
  test("clamps the projection to endpoints, snapshots the segment, and accepts a point segment", () => {
    const start = point(-1, 0, 0);
    const end = point(1, 0, 0);
    const distance = MathEngine.preparePointSegmentDistance(start, end);
    const squared = MathEngine.preparePointSegmentDistanceSquared(start, end);
    start.y = end.y = 2;
    near(distance(point(0, -1, 0)), 1, 1e-12);
    near(squared(point(0, -1, 0)), 1, 1e-12);
    near(distance(point(4, 4, 0)), 5, 1e-12);
    near(squared(point(4, 4, 0)), 25, 1e-12);

    const origin = point(0, 0, 0);
    near(MathEngine.preparePointSegmentDistance(origin, origin)(point(0, 3, 4)), 5, 1e-12);
    const middle = point(5e-11, 0, 0);
    const far = point(1e-10, 0, 0);
    near(MathEngine.preparePointSegmentDistance(origin, far)(middle), 0, 1e-25);
    near(MathEngine.prepareClosestPointOnSegmentXZ(origin, far)(middle).x, middle.x, 1e-25);
  });

  test("returns exact dyadic squares or their binary64 saturation", () => {
    const origin = point(0, 0, 0);
    const squared = MathEngine.preparePointSegmentDistanceSquared(origin, origin);
    for (const exponent of [-550, -537, 250, 550]) {
      const sample = point(2 ** exponent, 0, 0);
      const expected = 2 ** (2 * exponent);
      assert.equal(squared(sample), expected);
      assert.equal(MathEngine.segmentSegmentDistanceSquared(origin, origin, sample, sample), expected);
    }
  });
});

describe("planar hull queries", () => {
  const square = [point(0, 0, 0), point(2, 0, 0), point(2, 0, 2), point(0, 0, 2)];

  test("keeps extreme hull vertices and drops duplicate, interior and collinear points", () => {
    const hull = MathEngine.prepareConvexHull2D();
    assert.deepEqual(new Set(hull([...square, square[0]!, point(1, 0, 1)])), new Set(square));
    assert.deepEqual(hull([point(0, 0, 0), point(1, 0, 0), point(2, 0, 0)]), [
      point(0, 0, 0), point(2, 0, 0),
    ]);
    // Two points share the least x; both stay on the hull.
    assert.equal(hull([point(0, 0, 2), point(0, 0, 0), point(2, 0, 1)]).length, 3);
    assert.equal(hull([]).length, 0);
    assert.equal(hull([square[0]!]).length, 1);
  });

  test("distinguishes interior, edge, corner, degenerate and empty hulls", () => {
    const contains = MathEngine.preparePointInHull(square);
    const distance = MathEngine.preparePointHullDistance(square);
    assert.equal(contains(point(1, 0, 1)), true);
    assert.equal(contains(point(3, 0, 1)), false);
    assert.equal(MathEngine.preparePointInHull(square.slice(0, 2))(square[0]!), false);
    near(distance(point(1, 0, 1)), 0, 1e-12);
    near(distance(point(3, 0, 1)), 1, 1e-12);
    near(distance(point(5, 0, 6)), 5, 1e-12);
    near(MathEngine.preparePointHullDistance(square.slice(0, 2))(point(1, 0, 1)), 1, 1e-12);
    near(MathEngine.preparePointHullDistance(square.slice(0, 1))(point(3, 0, 4)), 5, 1e-12);
    assert.equal(MathEngine.preparePointHullDistance([])(square[0]!), Infinity);
  });

  test("finds nearest edges and clamps projected points on a planar segment", () => {
    near(MathEngine.prepareNearestHullEdge(square)(point(3, 0, 1)).distance, 1, 1e-12);
    const single = MathEngine.prepareNearestHullEdge(square.slice(0, 1))(point(3, 0, 0));
    near(single.distance, 3, 1e-12);
    assert.deepEqual(single.start, single.end);
    assert.throws(() => MathEngine.prepareNearestHullEdge([])(square[0]!), /nonempty hull/);
    const project = MathEngine.prepareClosestPointOnSegmentXZ(square[0]!, square[1]!);
    assert.deepEqual(project(point(-1, 0, 0)), square[0]);
    assert.deepEqual(project(point(1, 0, 1)), point(1, 0, 0));
    assert.deepEqual(project(point(3, 0, 0)), square[1]);
    const collapsed = MathEngine.prepareClosestPointOnSegmentXZ(square[0]!, square[0]!);
    assert.deepEqual(collapsed(point(3, 0, 0)), square[0]);
  });
});

function point(x: number, y: number, z: number): IAutoMovieVector3 {
  return { x, y, z };
}

function near(actual: number, expected: number, tolerance: number): void {
  assert.ok(Math.abs(actual - expected) <= tolerance, `Expected ${actual} within ${tolerance} of ${expected}.`);
}
