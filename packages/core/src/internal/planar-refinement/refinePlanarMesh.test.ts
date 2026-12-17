import type { AutoMovieVector2Tuple } from "@automovie/interface";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { expect, it } from "vitest";

import { incircleSolidChart } from "../solid-chart-mesh/incircleSolidChart";
import { solidMeshPlanTriangulate } from "../solid-mesh/solidMeshPlanTriangulate";
import { refinePlanarMesh } from "./refinePlanarMesh";

/** The Delaunay triangulation of a 2 by 1 rectangle with `n` steps along each metre. */
function rectangle(n: number): {
  points: AutoMovieVector2Tuple[];
  triangles: (readonly [number, number, number])[];
} {
  const corners: AutoMovieVector2Tuple[] = [[0, 0], [2, 0], [2, 1], [0, 1]];
  const points: AutoMovieVector2Tuple[] = corners.flatMap((a, i) => {
    const b: AutoMovieVector2Tuple = corners[(i + 1) % 4]!;
    const steps: number = n * (i % 2 ? 1 : 2);
    return Array.from({ length: steps }, (_, k): AutoMovieVector2Tuple => [
      a[0] + (b[0] - a[0]) * k / steps, a[1] + (b[1] - a[1]) * k / steps,
    ]);
  });
  const plan = solidMeshPlanTriangulate(
    new Map(points.entries()),
    points.map((_, i) => ({ a: i, b: (i + 1) % points.length, turn: 0 })),
    (x, y) => x > 0 && x < 2 && y > 0 && y < 1,
  );
  assert.ok(plan.success);
  return { points, triangles: plan.value.triangles.map(({ vertices }) => vertices) };
}

it("keeps the outline and area while its faces come within the edge length", () => {
  const n: number = 5;
  const { points, triangles } = rectangle(n);
  const outline: number = 6 * n;
  const kept: AutoMovieVector2Tuple[] = points.slice();
  const faces = refinePlanarMesh(points, triangles, 1.43 / n);
  assert.deepEqual(points.slice(0, kept.length), kept);
  let area: number = 0;
  const directed: Set<string> = new Set();
  for (const face of faces) {
    const [a, b, c] = face.map((v) => points[v]!) as [
      AutoMovieVector2Tuple, AutoMovieVector2Tuple, AutoMovieVector2Tuple,
    ];
    const twice: number = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    assert.ok(twice > 0);
    area += twice / 2;
    face.forEach((v, k) => directed.add(`${v}:${face[(k + 1) % 3]}`));
    // Away from the outline nothing excuses a long edge.
    if (face.every((v) => v >= outline))
      for (const [p, q] of [[a, b], [b, c], [c, a]] as const)
        expect(Math.hypot(p[0] - q[0], p[1] - q[1])).toBeLessThanOrEqual(1.43 / n);
  }
  assert.ok(nclose(area, 2, 1e-12));
  const border: string[] = [...directed].filter((key) =>
    !directed.has(key.split(":").reverse().join(":")));
  assert.deepEqual(
    border.sort(),
    Array.from({ length: outline }, (_, i) => `${i}:${(i + 1) % outline}`).sort(),
  );
});

it("leaves a Delaunay triangulation Delaunay", () => {
  // The two right triangles of a square share its circle.
  const points: AutoMovieVector2Tuple[] = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const at = (v: number): AutoMovieVector2Tuple => points[v]!;
  const faces = refinePlanarMesh(points, [[0, 1, 2], [0, 2, 3]], 1.3);
  assert.deepEqual(at(4), [0.5, 0.5]);
  assert.equal(faces.length, 4);
  for (const [a, b, c] of faces)
    for (const p of points)
      assert.ok(incircleSolidChart(at(a), at(b), at(c), p) <= 0);
});

it("refuses an edge length that is not positive", () => {
  for (const size of [0, -1, NaN])
    assert.throws(() => refinePlanarMesh([], [], size), RangeError);
});
