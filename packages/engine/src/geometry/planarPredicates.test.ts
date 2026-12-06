import {
  AutoMovieEngineGeometry as Geometry,
  AutoMovieEnginePlanarArea as Area,
  AutoMovieEnginePlanarGeometry as Architecture,
} from "@automovie/engine";
import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";

describe("planar orientation and area", () => {
  test("reports oriented double area and exact collinearity", () => {
    const a = point(1, 1);
    const b = point(3, 1);
    const c = point(1, 4);
    assert.equal(Geometry.planarCross(a, b, c), 6);
    assert.equal(Geometry.planarCross(a, c, b), -6);
    assert.equal(Geometry.planarCross(a, b, point(4, 1)), 0);
  });

  test("keeps translated and thin area finite, reverses its sign with winding and gives no area without three turning corners", () => {
    const low = 1e12;
    const square = [point(low, low), point(low + 1, low), point(low + 1, low + 1), point(low, low + 1)];
    assert.equal(Area.measure(square), 1);
    assert.equal(Area.measureDoubled([...square].reverse()), -2);
    const line = [point(low, low), point(low + 1, low + 1), point(low + 2, low + 2)];
    for (const ring of [[], line.slice(0, 1), line.slice(0, 2), line]) {
      assert.equal(Area.measure(ring), 0);
      assert.equal(Area.measureDoubled(ring), 0);
    }
    const thin = [
      point(-1e308, -1e-308), point(1e308, -1e-308),
      point(1e308, 1e-308), point(-1e308, 1e-308),
    ];
    assert.ok(Math.abs(Area.measure(thin) - 4) <= 1e-12);
    assert.ok(Math.abs(Area.measureDoubled(thin) - 8) <= 1e-12);
  });
});

describe("planar containment and clipping", () => {
  test("counts crossings independent of winding on concave and extreme-scale rings", () => {
    const l = [point(0, 0), point(2, 0), point(2, 1), point(1, 1), point(1, 2), point(0, 2)];
    for (const ring of [l, [...l].reverse()]) {
      assert.equal(Geometry.pointInPlanarRing(point(0.5, 1.5), ring), true);
      assert.equal(Geometry.pointInPlanarRing(point(1.5, 0.5), ring), true);
      assert.equal(Geometry.pointInPlanarRing(point(1.5, 1.5), ring), false);
      assert.equal(Geometry.pointInPlanarRing(point(0.5, -0.5), ring), false);
    }
    const far = Number.MAX_VALUE;
    const skew = [point(-far, -2), point(far, 2), point(far, 4), point(-far, 4)];
    for (const ring of [skew, [...skew].reverse()]) {
      assert.equal(Geometry.pointInPlanarRing(point(-1, 0), ring), true);
      assert.equal(Geometry.pointInPlanarRing(point(1, 0), ring), false);
    }
    assert.equal(Architecture.pointInPolygon(point(0, 0.5), l), true);
    assert.equal(Architecture.pointInPolygon(point(3, 0.5), l), false);
  });

  test("includes crossings, endpoint touches, overlaps and collinear points symmetrically", () => {
    const origin = point(0, 0);
    const end = point(2, 0);
    const middle = point(1, 0);
    for (const [a, b, c, d, expected] of [
      [origin, point(2, 2), point(0, 2), end, true],
      [origin, end, middle, point(1, 1), true],
      [origin, end, end, point(2, 1), true],
      [origin, end, middle, point(3, 0), true],
      [origin, end, point(1, 1e-6), point(1, 1), false],
      [origin, end, point(3, 0), point(4, 0), false],
      [origin, end, point(0, 1), point(2, 1), false],
      [origin, end, middle, middle, true],
      [origin, end, point(3, 0), point(3, 0), false],
    ] as const) {
      assert.equal(Geometry.planarSegmentsMeet(a, b, c, d), expected);
      assert.equal(Geometry.planarSegmentsMeet(c, d, a, b), expected);
    }
  });

  test("clips clockwise and counterclockwise half-planes including contact and degeneration", () => {
    const subject = square(0, 2);
    const clip = square(1, 3);
    const expected = square(1, 2);
    const points = (ring: readonly [number, number][]): Set<string> =>
      new Set(ring.map(([x, y]) => `${x},${y}`));
    assert.deepEqual(Geometry.intersectConvexPolygons(subject, clip), expected);
    assert.deepEqual(points(Geometry.intersectConvexPolygons(subject, [...clip].reverse())), points(expected));
    const clockwise = Geometry.intersectConvexPolygons([...subject].reverse(), clip);
    const signed = clockwise.reduce((area, [x, y], index) => {
      const [nextX, nextY] = clockwise[(index + 1) % clockwise.length]!;
      return area + x * nextY - y * nextX;
    }, 0);
    assert.equal(signed, -2);
    assert.deepEqual(Geometry.intersectConvexPolygons(square(0, 1), square(1, 2)), [[1, 1]]);
    assert.deepEqual(Geometry.intersectConvexPolygons(square(0, 1), square(5, 6)), []);
    assert.deepEqual(Geometry.intersectConvexPolygons(square(0, 1), [[0, 0], [1, 0], [2, 0]]), []);
    const far = 1e12;
    const translated = Geometry.intersectConvexPolygons(square(far + 0.5, far + 2), square(far, far + 1));
    assert.deepEqual(points(translated.map(([x, y]) => [x - far, y - far])), points(square(0.5, 1)));
  });
});

function square(low: number, high: number): [number, number][] {
  return [[low, low], [high, low], [high, high], [low, high]];
}

function point(x: number, y: number): IAutoMoviePlanarPoint {
  return { x, y };
}
