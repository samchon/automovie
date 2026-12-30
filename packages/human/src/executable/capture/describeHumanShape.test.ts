import assert from "node:assert/strict";
import { test } from "vitest";

import { describeHumanShape } from "./describeHumanShape";
import { longestHumanShapeEdge } from "./longestHumanShapeEdge";

test("a second opposite pair on the same edge cannot hide non-manifold incidence", (): void => {
  const triangles = (...indices: number[]): string => describeHumanShape({
    positions: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1),
    indices: Uint32Array.from(indices),
    owners: new Int32Array(6),
    parts: ["head"],
  });
  assert.match(triangles(0, 1, 2, 0, 1, 3), /4 open edges, 1 same direction, 0 non-manifold edges/u);
  const tetrahedron = triangles(0, 1, 2, 0, 4, 1, 1, 4, 2, 2, 4, 0);
  assert.match(tetrahedron, /^4 vertices, 0 open edges, 0 same direction, 0 non-manifold edges, Euler 2, 2 unused points/u);
  assert.match(triangles(0, 1, 2, 1, 0, 3, 0, 1, 4, 1, 0, 5), /8 open edges, 0 same direction, 1 non-manifold edges/u);
});

test("the longest edge keeps the split corner reaching the origin and ignores unreferenced points", (): void => {
  const points = [0, 0, 0, 0, 3, 0, 4, 3, 0, 0, 20, 0];
  assert.deepEqual(longestHumanShapeEdge(points, [0, 1, 2]), { from: 2, to: 0, length: 5 });
  assert.deepEqual(longestHumanShapeEdge(points.slice(0, 9), null), { from: 2, to: 0, length: 5 });
  assert.throws(() => longestHumanShapeEdge(points, [0, 1, 5]), /Invalid edge/u);
});
