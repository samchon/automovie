import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryMath } from "../algebra/AutoMovieGeometryMath";
import { AutoMovieGeometryPlanarHull } from "./AutoMovieGeometryPlanarHull";

describe("AutoMovieGeometryPlanarHull", (): void => {
  test("preserves a determinant-one corner on the fast star walk and the sorted chain", () => {
    const hull = AutoMovieGeometryPlanarHull.prepareVertices("x", "y");
    const xz = AutoMovieGeometryMath.prepareConvexHull2D();
    const m = 536870912;
    const h = 2 * m - 3;
    for (const n of [16, 32]) {
      for (const scale of [1, 2 ** -600, 2 ** 600]) {
        const at = (x: number, y: number) => ({ x: x * scale, y: y * scale, z: y * scale });
        // The two vectors from A are (m,1-m) and (2m-1,3-2m).
        const a = at(-m, 0), b = at(0, 1 - m), c = at(m - 1, -h);
        const d = at(m - 1, h), e = at(-m, h);
        const side = Array.from({ length: n - 5 }, (_, i) => at(m - 1, (i - n / 2) * 1024));
        const ring = [a, b, c, ...side, d, e];
        const expected = [a, b, c, d, e];
        for (const input of [ring, [...ring].reverse(), [a, e, b, c, ...side, d], [a, b, c, d, e]]) {
          for (const result of [hull(input), xz(input)]) {
            assert.equal(result.length, expected.length);
            expected.forEach((p, i) => assert.equal(result[i], p));
          }
        }
      }
    }
  });

  test("counts coordinate reads on convex, star, sorted and interior-heavy hulls", () => {
    const hull = AutoMovieGeometryPlanarHull.prepareVertices("x", "y");
    for (const n of [128, 256]) {
      const convex = Array.from({ length: n }, (_, x) => ({ x, y: x * x }));
      const star = [{ x: -4, y: -4 }, { x: 4, y: -4 }, { x: 4, y: 4 },
        ...Array.from({ length: n - 4 }, (_, i) => ({ x: 3 - i * 6 / n, y: 3 })),
        { x: -4, y: 4 }];
      const cloud = [star[0]!, star[2]!, star[1]!, star.at(-1)!, ...star.slice(3, -1)];
      const corners = [star[0]!, star[1]!, star[2]!, star.at(-1)!];
      const count = (input: typeof convex, expected: typeof convex) => {
        let reads = 0;
        const output = hull(input.map((point) => ({
          point, get x() { ++reads; return point.x; }, get y() { ++reads; return point.y; },
        })));
        assert.deepEqual(output.map((p) => p.point), expected);
        return reads;
      };
      assert.ok(count([...convex].reverse(), convex) <= 2 * n);
      assert.ok(count(star, corners) <= 6 * n);
      assert.ok(count(convex, convex) <= 20 * n);
      assert.ok(count(cloud, corners) <= 6 * n);
      assert.ok(count(convex.map((_, i) => convex[(37 * i) % n]!), convex) > 20 * n);
    }
  });

  test("keeps small boundary lengths after a long edge and handles overflow", () => {
    const length = AutoMovieGeometryPlanarHull.prepareBoundaryLength("x", "y");
    const width = 9007199254740992;
    const side = Array.from({ length: 17 }, (_, y) => ({ x: width, y }));
    const ring = [{ x: 0, y: 0 }, ...side, { x: 0, y: 16 }];
    assert.equal(length(ring), 2 * width + 32);
    assert.equal(length([...ring].reverse()), 2 * width + 32);
    assert.equal(length([{ x: Number.MAX_VALUE, y: 1 }, { x: -Number.MAX_VALUE, y: 1 }]), Infinity);
  });

  test("prepareVertices, preparePerimeter and prepareBoundaryLength hold across keys, shapes and scales", (): void => {
    const readXY = AutoMovieGeometryPlanarHull.prepareVertices("x", "y");
    const perimeterXY = AutoMovieGeometryPlanarHull.preparePerimeter("x", "y");
    const lengthXY = AutoMovieGeometryPlanarHull.prepareBoundaryLength("x", "y");

    for (const scale of [1e-3, 1, 1e3]) {
      const p0 = { x: 0, y: 0, tag: "a" };
      const p1 = { x: 4 * scale, y: 0, tag: "b" };
      const p2 = { x: 4 * scale, y: 3 * scale, tag: "c" };
      const p3 = { x: 0, y: 3 * scale, tag: "d" };
      const midEdge = { x: 2 * scale, y: 0, tag: "edge" };
      const interior = { x: 1.5 * scale, y: 1.2 * scale, tag: "inside" };
      const hull = readXY([interior, p2, midEdge, p0, p3, p1]);
      assert.deepEqual(hull, [p0, p1, p2, p3]);
      assert.equal(hull[0], p0);
      assert.ok(Math.abs(perimeterXY([interior, p2, midEdge, p0, p3, p1]) - 14 * scale) <= 1e-11 * scale);
      assert.ok(Math.abs(lengthXY(hull) - 14 * scale) <= 1e-11 * scale);

      const segment = [
        { x: 0, y: 0 },
        { x: 3 * scale, y: 4 * scale },
        { x: 1.5 * scale, y: 2 * scale },
      ];
      assert.ok(Math.abs(perimeterXY(segment) - 10 * scale) <= 1e-11 * scale);
    }

    const readTuple = AutoMovieGeometryPlanarHull.prepareVertices(0, 1);
    const perimeterTuple = AutoMovieGeometryPlanarHull.preparePerimeter(0, 1);
    const lengthTuple = AutoMovieGeometryPlanarHull.prepareBoundaryLength(0, 1);
    const tri: readonly (readonly [number, number])[] = [
      [0, 0],
      [3, 0],
      [0, 4],
      [1, 1],
    ];
    const triHull = readTuple(tri);
    assert.equal(triHull.length, 3);
    assert.ok(Math.abs(perimeterTuple(tri) - 12) <= 1e-12);
    assert.ok(Math.abs(lengthTuple(triHull) - 12) <= 1e-12);

    assert.deepEqual(readXY([]), []);
    assert.deepEqual(readXY([{ x: 5, y: -2 }]), [{ x: 5, y: -2 }]);
    assert.equal(perimeterXY([]), 0);
    assert.equal(perimeterXY([{ x: 5, y: -2 }]), 0);
    assert.equal(lengthXY([]), 0);
    assert.equal(lengthXY([{ x: 5, y: -2 }]), 0);
  });
});
