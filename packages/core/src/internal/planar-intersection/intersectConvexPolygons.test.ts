import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { intersectConvexPolygons } from "./intersectConvexPolygons";

type P = [number, number];

function area(polygon: readonly P[]): number {
  let twice: number = 0;
  for (let i: number = 0; i < polygon.length; ++i) {
    const a: P = polygon[i]!;
    const b: P = polygon[(i + 1) % polygon.length]!;
    twice += a[0] * b[1] - a[1] * b[0];
  }
  return twice / 2;
}

const sorted = (polygon: readonly P[]): string[] => polygon.map((q: P) => q.join(",")).sort();

describe("intersectConvexPolygons", () => {
  test("clips two overlapping squares to their unit overlap without duplicate vertices", () => {
    const result: P[] = intersectConvexPolygons([[0, 0], [2, 0], [2, 2], [0, 2]], [[1, 1], [3, 1], [3, 3], [1, 3]]);
    assert.deepEqual(sorted(result), ["1,1", "1,2", "2,1", "2,2"]);
    assert.equal(area(result), 1);
  });

  test("gives the same region for a clockwise boundary", () => {
    const result: P[] = intersectConvexPolygons([[0, 0], [2, 0], [2, 2], [0, 2]], [[1, 3], [3, 3], [3, 1], [1, 1]]);
    assert.deepEqual(sorted(result), ["1,1", "1,2", "2,1", "2,2"]);
  });

  test("keeps the subject's winding and starting corner", () => {
    const square = (low: number, high: number): P[] => [[low, low], [high, low], [high, high], [low, high]];
    assert.deepEqual(intersectConvexPolygons(square(0, 2), square(1, 3)), square(1, 2));
    // A clockwise subject yields the overlap clockwise, of signed area -1.
    assert.equal(area(intersectConvexPolygons([...square(0, 2)].reverse(), square(1, 3))), -1);
  });

  test("reduces a corner contact to its point and clips far from the origin", () => {
    const square = (low: number, high: number): P[] => [[low, low], [high, low], [high, high], [low, high]];
    assert.deepEqual(intersectConvexPolygons(square(0, 1), square(1, 2)), [[1, 1]]);
    const far: number = 1e12;
    const translated: P[] = intersectConvexPolygons(square(far + 0.5, far + 2), square(far, far + 1));
    assert.deepEqual(sorted(translated.map(([x, y]: P): P => [x - far, y - far])), sorted(square(0.5, 1)));
  });

  test("keeps a contained subject and empties a disjoint one or a degenerate boundary", () => {
    const inner: P[] = [[1, 1], [2, 1], [1.5, 2]];
    assert.deepEqual(sorted(intersectConvexPolygons(inner, [[0, 0], [4, 0], [4, 4], [0, 4]])), sorted(inner));
    assert.deepEqual(intersectConvexPolygons(inner, [[5, 5], [6, 5], [6, 6], [5, 6]]), []);
    assert.deepEqual(intersectConvexPolygons(inner, [[0, 0], [1, 1], [2, 2]]), []);
  });
});
