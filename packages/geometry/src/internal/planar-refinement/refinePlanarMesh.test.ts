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

it("keeps the outline and area and fills the inside with even faces", () => {
  const n: number = 5;
  const { points, triangles } = rectangle(n);
  const outline: number = 6 * n;
  const kept: AutoMovieVector2Tuple[] = points.slice();
  const faces = refinePlanarMesh(points, triangles, 1 / n);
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
    // Between lattice points every edge is one spacing. Beside the outline the derived bound holds.
    const most: number = face.every((v) => v >= outline) ? 1 + 1e-12 : 1.87;
    for (const [p, q] of [[a, b], [b, c], [c, a]] as const)
      expect(Math.hypot(p[0] - q[0], p[1] - q[1])).toBeLessThanOrEqual(most / n);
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
  const { points, triangles } = rectangle(5);
  const at = (v: number): AutoMovieVector2Tuple => points[v]!;
  for (const [a, b, c] of refinePlanarMesh(points, triangles, 1 / 5))
    for (const p of points)
      assert.ok(incircleSolidChart(at(a), at(b), at(c), p) <= 0);
});

it("keeps clear of held edges and of a point that stands alone", () => {
  // A square of two metres cut into a fan about its centre, with one spoke held.
  const points: AutoMovieVector2Tuple[] = [[0, 0], [2, 0], [2, 2], [0, 2], [1, 1]];
  const fan = [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]] as const;
  const free = points.slice();
  refinePlanarMesh(free, fan, 0.3);
  assert.ok(free.length > 5);
  for (const [x, y] of free.slice(5)) assert.ok(Math.hypot(x - 1, y - 1) >= 0.56 * 0.3);
  const faces = refinePlanarMesh(points, fan, 0.3, [[2, 4]]);
  const sides: Set<string> = new Set(faces.flatMap((face) => face.map((v, k) => `${v}:${face[(k + 1) % 3]}`)));
  assert.ok(sides.has("2:4") && sides.has("4:2"));
  // The spoke runs along x = y from the centre.
  for (const [x, y] of points.slice(5))
    if (x + y >= 2) assert.ok(Math.abs(x - y) / Math.SQRT2 >= 0.56 * 0.3 * (1 - 1e-12));
});

it("refuses a spacing that is not positive", () => {
  for (const size of [0, -1])
    assert.throws(() => refinePlanarMesh([], [], size), RangeError);
});
