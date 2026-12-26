import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { tapeHumanPoints } from "./tapeHumanPoints";

type Point = readonly [number, number];

/** The original projected hull, including its start corner and sum order. */
function projected(points: readonly Point[]): number {
  const hull: IAutoMovieVector3[] = AutoMovieGeometryMath.prepareConvexHull2D()(
    points.map(([x, z]) => ({ x, y: 0, z })),
  );
  let length: number = 0;
  for (let i: number = 0; i < hull.length; ++i) {
    const a: IAutoMovieVector3 = hull[i]!;
    const b: IAutoMovieVector3 = hull[(i + 1) % hull.length]!;
    length += AutoMovieGeometryMath.hypot(b.x - a.x, b.z - a.z);
  }
  return length;
}

test("the tape follows the same boundary across duplicates, hollows and straight runs", (): void => {
  const cases: Point[][] = [
    [], [[0, 0]], [[1, 2], [1, 2]], [[0, 0], [-0, 0], [0, -0]],
    [[2, 3], [0, 1], [-1, 0], [0, 1], [-1, 0], [2, 3]],
    [[2, 4], [1, 1], [0, 0], [2, 4], [1, -3], [0, 0], [3, 0], [1, 1]],
  ];
  for (const points of cases) assert.equal(tapeHumanPoints(points), projected(points));
});

test("the tape walks sorted pairs directly with linear reads on ordered sections", (): void => {
  for (const count of [360, 720]) {
    let reads: number = 0;
    let copies: number = 0;
    const points: Point[] = Array.from({ length: count }, (_, i): Point => {
      const point: [number, number] = [i, i * i];
      return new Proxy(point, {
        get(target, key, receiver) {
          if (key === Symbol.iterator) ++copies;
          if (key === "0" || key === "1") ++reads;
          return Reflect.get(target, key, receiver);
        },
      });
    });
    const actual: number = tapeHumanPoints(points);
    assert.equal(copies, 0);
    // One sorted run, two chain walks with at most one pop per point, then the perimeter.
    assert.ok(reads > 0 && reads <= 40 * count, String(reads));
    assert.equal(actual, projected(points));
  }
});
