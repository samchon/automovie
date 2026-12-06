import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { clipPlanarPolygonEdge } from "./clipPlanarPolygonEdge";

type P = [number, number];
const x = ([px]: P): number => px;
/** The point where the edge crosses x = 0. */
const cross = (from: P, to: P, a: number, b: number): P => [0, from[1] + ((to[1] - from[1]) * a) / (a - b)];

describe("clipPlanarPolygonEdge", () => {
  test("keeps the part of a square at or past the line, adding both crossings", () => {
    // Square from x = -1 to 1 clipped to x >= 0 (Sutherland-Hodgman, one edge).
    const square: P[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    assert.deepEqual(clipPlanarPolygonEdge(square, x, 0, cross), [[0, -1], [1, -1], [1, 1], [0, 1]]);
  });

  test("keeps a polygon wholly inside and drops one wholly outside", () => {
    const right: P[] = [[1, 0], [2, 0], [2, 1]];
    assert.deepEqual(clipPlanarPolygonEdge(right, x, 0, cross), right);
    assert.deepEqual(clipPlanarPolygonEdge(right, x, 3, cross), []);
    assert.deepEqual(clipPlanarPolygonEdge([], x, 0, cross), []);
  });

  test("adds a crossing at a vertex on the line, as Sutherland-Hodgman does, and skips an undefined one", () => {
    // Entering at (0, 0) and leaving at (0, 2), both on the line.
    const touching: P[] = [[0, 0], [1, 1], [0, 2], [-1, 1]];
    assert.deepEqual(clipPlanarPolygonEdge(touching, x, 0, cross), [[0, 0], [0, 0], [1, 1], [0, 2], [0, 2]]);
    const square: P[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    assert.deepEqual(clipPlanarPolygonEdge(square, x, 0, () => undefined), [[1, -1], [1, 1]]);
  });
});
