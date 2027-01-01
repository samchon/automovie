import type { AutoMovieVector2Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { triangulatePlanarGraph } from "./triangulatePlanarGraph";

const ringOf = (start: number, count: number): [number, number][] =>
  Array.from({ length: count }, (_, i): [number, number] => [start + i, start + ((i + 1) % count)]);

/** Twice the area of a triangle, above 0 for a counterclockwise one. */
const doubled = (points: readonly AutoMovieVector2Tuple[], corners: readonly [number, number, number]): number => {
  const [a, b, c] = corners.map((v) => points[v]!) as [AutoMovieVector2Tuple, AutoMovieVector2Tuple, AutoMovieVector2Tuple];
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
};


/** Independent circumcentre of a triangle from its perpendicular-bisector intersection. */
const circumcentre = (a: AutoMovieVector2Tuple, b: AutoMovieVector2Tuple, c: AutoMovieVector2Tuple): [number, number] => {
  const d: number = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
  const a2: number = a[0] * a[0] + a[1] * a[1];
  const b2: number = b[0] * b[0] + b[1] * b[1];
  const c2: number = c[0] * c[0] + c[1] * c[1];
  return [
    (a2 * (b[1] - c[1]) + b2 * (c[1] - a[1]) + c2 * (a[1] - b[1])) / d,
    (a2 * (c[0] - b[0]) + b2 * (a[0] - c[0]) + c2 * (b[0] - a[0])) / d,
  ];
};
const squaredDistance = (a: AutoMovieVector2Tuple, b: readonly [number, number]): number =>
  (a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]);
const outsideOrOnCircumcircle = (
  a: AutoMovieVector2Tuple,
  b: AutoMovieVector2Tuple,
  c: AutoMovieVector2Tuple,
  d: AutoMovieVector2Tuple,
): boolean => {
  const centre = circumcentre(a, b, c);
  const radius2 = squaredDistance(a, centre);
  return squaredDistance(d, centre) >= radius2 - 1e-12 * (radius2 + squaredDistance(d, centre) + 1);
};
describe("triangulatePlanarGraph", (): void => {
  test("makes a fan of points on one circle, whichever way the ring runs", (): void => {
    const points: AutoMovieVector2Tuple[] = [[5, 0], [4, 3], [3, 4], [0, 5], [-3, 4], [-5, 0]];
    const fan = [[0, 1, 5], [1, 2, 5], [2, 3, 5], [3, 4, 5]];
    assert.deepEqual(triangulatePlanarGraph(points, ringOf(0, 6)).triangles, fan);
    assert.deepEqual(triangulatePlanarGraph(points, ringOf(0, 6).map(([a, b]) => [b, a])).triangles, fan);
  });

  test("fills an island in a hole again, without a mark for either", (): void => {
    const square = (low: number, high: number): AutoMovieVector2Tuple[] => [[low, low], [high, low], [high, high], [low, high]];
    const points: AutoMovieVector2Tuple[] = [...square(0, 9), ...square(2, 7), ...square(4, 5)];
    const { triangles } = triangulatePlanarGraph(points, [0, 4, 8].flatMap((start) => ringOf(start, 4)));
    assert.equal(triangles.reduce((sum, corners) => sum + doubled(points, corners), 0) / 2, 81 - 25 + 1);
    assert.equal(triangles.filter((corners) => corners.every((v) => v >= 8)).length, 2);
  });

  test("keeps a line whole through many triangles and stays Delaunay beside it", (): void => {
    // Ten points stand close to the line, by turns on both sides of it.
    const points: AutoMovieVector2Tuple[] = [
      [-1, -5], [21, -5], [21, 5], [-1, 5], [0, 0], [20, 0],
      ...Array.from({ length: 10 }, (_, k): AutoMovieVector2Tuple => [2 * k + 1, k % 2 ? 0.25 : -0.25]),
    ];
    const { triangles, held, crossing } = triangulatePlanarGraph(points, ringOf(0, 4), [[4, 5]]);
    assert.deepEqual([held, crossing], [[[4, 5]], null]);
    // Of 16 points, four of them on the border.
    assert.equal(triangles.length, 2 * 16 - 2 - 4);
    assert.ok(triangles.every((corners) => doubled(points, corners) > 0));
    assert.equal(triangles.reduce((sum, corners) => sum + doubled(points, corners), 0) / 2, 220);
    const across: Map<string, number> = new Map(
      triangles.flatMap((corners) => corners.map((v, k): [string, number] => [`${v}:${corners[(k + 1) % 3]}`, corners[(k + 2) % 3]!])),
    );
    assert.ok(across.has("4:5") && across.has("5:4"));
    for (const [edge, tip] of across) {
      const [a, b] = edge.split(":").map(Number) as [number, number];
      const other: number | undefined = across.get(`${b}:${a}`);
      if (other === undefined || edge === "4:5" || edge === "5:4") continue;
      assert.ok(outsideOrOnCircumcircle(points[a]!, points[b]!, points[tip]!, points[other]!), edge);
    }
  });

  test("cuts a line at a point on it, and tells two that cross without one", (): void => {
    const corners: AutoMovieVector2Tuple[] = [[0, 0], [4, 0], [4, 4], [0, 4]];
    const cut = triangulatePlanarGraph([...corners, [2, 2]], ringOf(0, 4), [[0, 2], [1, 3]]);
    assert.deepEqual(cut.held, [[0, 4], [4, 2], [1, 4], [4, 3]]);
    assert.equal(cut.crossing, null);
    const crossed = triangulatePlanarGraph(corners, ringOf(0, 4), [[0, 2], [1, 3]]);
    assert.deepEqual(crossed.held, [[0, 2]]);
    assert.deepEqual(crossed.crossing, [[1, 3], [2, 0]]);
    assert.equal(crossed.triangles.length, 2);
  });

  test("counts points at one place as the first, and gives nothing without an area", (): void => {
    const points: AutoMovieVector2Tuple[] = [[0, 0], [8, 0], [8, 8], [0, 8], [0, 0], [1, 4], [4, 1]];
    const { triangles } = triangulatePlanarGraph(points, [...ringOf(0, 4), ...ringOf(4, 3)]);
    assert.equal(triangles.reduce((sum, corners) => sum + doubled(points, corners), 0) / 2, 64 - 7.5);
    assert.ok(!triangles.flat().includes(4));
    assert.deepEqual(triangulatePlanarGraph([[1, 1], [1, 1]], ringOf(0, 2)).triangles, []);
    assert.deepEqual(triangulatePlanarGraph([[0, 0], [1, 0], [2, 0]], [[0, 1], [1, 2], [2, 0]]).triangles, []);
  });

  test("chooses the Delaunay diagonal of a convex quadrilateral and rejects the wrong diagonal by the circumcircle test", (): void => {
    const points: AutoMovieVector2Tuple[] = [[0, 0], [2, 0], [2, 1], [0, 1.5]];
    const { triangles } = triangulatePlanarGraph(points, ringOf(0, 4));
    assert.equal(triangles.length, 2);
    const hasEdge = (a: number, b: number): boolean =>
      triangles.some((corners) => {
        for (let k = 0; k < 3; ++k) {
          const from = corners[k]!;
          const to = corners[(k + 1) % 3]!;
          if ((from === a && to === b) || (from === b && to === a)) return true;
        }
        return false;
      });
    // Independent circumcentre squared distances: diagonal 0-2 keeps vertex 3 outside (0,1,2)'s circle,
    // while diagonal 1-3 would keep vertex 0 inside (1,2,3)'s circle.
    assert.ok(outsideOrOnCircumcircle(points[0]!, points[1]!, points[2]!, points[3]!));
    assert.ok(!outsideOrOnCircumcircle(points[1]!, points[2]!, points[3]!, points[0]!));
    assert.ok(hasEdge(0, 2) && !hasEdge(1, 3));
    // The chosen diagonal is shared twice with opposite orientations, and every internal edge
    // has its opposite vertex on or outside its independently derived circumcircle.
    const across: Map<string, number> = new Map(
      triangles.flatMap((corners) => corners.map((v, k): [string, number] => [`${v}:${corners[(k + 1) % 3]}`, corners[(k + 2) % 3]!])),
    );
    assert.ok(across.has("0:2") && across.has("2:0"));
    assert.ok(!across.has("1:3") && !across.has("3:1"));
    for (const [edge, tip] of across) {
      const [a, b] = edge.split(":").map(Number) as [number, number];
      const other: number | undefined = across.get(`${b}:${a}`);
      if (other === undefined) continue;
      assert.ok(outsideOrOnCircumcircle(points[a]!, points[b]!, points[tip]!, points[other]!), edge);
    }
  });

  test("triangulates large rings and grids with exact Delaunay property and reduced orientation work", (): void => {
    for (const sides of [32, 64]) {
      const points: AutoMovieVector2Tuple[] = Array.from({ length: sides }, (_, i): AutoMovieVector2Tuple => {
        const angle: number = (2 * Math.PI * i) / sides;
        const r: number = i % 2 === 0 ? 10 : 8.5;
        return [r * Math.cos(angle), r * Math.sin(angle)];
      });
      const out = triangulatePlanarGraph(points, ringOf(0, sides));
      assert.equal(out.crossing, null);
      assert.equal(out.triangles.length, sides - 2);
      assert.ok(out.triangles.every((corners) => doubled(points, corners) > 0));
      let expectedTwice: number = 0;
      for (let i: number = 0; i < sides; ++i) {
        const a = points[i]!;
        const b = points[(i + 1) % sides]!;
        expectedTwice += a[0] * b[1] - a[1] * b[0];
      }
      const actualTwice: number = out.triangles.reduce((sum, corners) => sum + doubled(points, corners), 0);
      assert.ok(Math.abs(actualTwice - expectedTwice) <= 1e-9);
    }
  });
});
