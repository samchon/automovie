import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector2, IAutoMovieVector3 } from "@automovie/interface";

import { planarCross } from "../planar-intersection/planarCross";
import { triangulateRegion } from "../planar-region/triangulateRegion";
import { convexCell } from "./convexCell";
import { mergeConvexPolygons } from "./mergeConvexPolygons";
import { prismCell } from "./prismCell";

function polygonArea(loop: readonly IAutoMovieVector2[]): number {
  let sum: number = 0;
  for (let i: number = 0; i < loop.length; ++i) {
    const a: IAutoMovieVector2 = loop[i]!;
    const b: IAutoMovieVector2 = loop[(i + 1) % loop.length]!;
    sum += a.x * b.y - b.x * a.y;
  }
  return 0.5 * sum;
}

describe("prismCell and mergeConvexPolygons", () => {
  test("prismCell matches convexCell on convex polygons and strips collinear vertices", () => {
    const loop: readonly IAutoMovieVector2[] = [
      { x: 1, y: 2 },
      { x: 2.5, y: 2 },
      { x: 4, y: 2 },
      { x: 5, y: 3.5 },
      { x: 3.2, y: 6 },
      { x: 0.8, y: 4.2 },
    ];
    const depth: number = 0.75;
    const prism = prismCell(loop, depth);
    const vertices: IAutoMovieVector3[] = [];
    for (const z of [-depth / 2, depth / 2])
      for (const { x, y } of loop) vertices.push({ x, y, z });
    const ref = convexCell(vertices);
    assert.ok(prism !== null && ref !== null);
    assert.equal(prism.cell!.hull.faces.length, ref.cell!.hull.faces.length);
    assert.equal(prism.cell!.points.length, ref.cell!.points.length);
    assert.ok(Math.abs(prism.volume - ref.volume) < 1e-12);
    assert.ok(Math.abs(prism.centroid.x - ref.centroid.x) < 1e-12);
    assert.ok(Math.abs(prism.centroid.y - ref.centroid.y) < 1e-12);
    assert.ok(Math.abs(prism.centroid.z - ref.centroid.z) < 1e-12);
    assert.ok(Math.abs(prism.unit.x - ref.unit.x) < 1e-12);
    assert.ok(Math.abs(prism.unit.y - ref.unit.y) < 1e-12);
    assert.ok(Math.abs(prism.unit.z - ref.unit.z) < 1e-12);
    // Collinear midpoint (2.5, 2) was stripped, leaving 5 sides + 2 caps = 7 faces.
    assert.equal(prism.cell!.hull.faces.length, 7);
    assert.equal(prism.cell!.hull.edges?.length, 15);
  });

  test("mergeConvexPolygons collapses triangulated frames with holes into fewer convex pieces", () => {
    const outer: readonly IAutoMovieVector2[] = [
      { x: 0, y: 0 },
      { x: 6, y: 0 },
      { x: 6, y: 4 },
      { x: 0, y: 4 },
    ];
    const holes: readonly (readonly IAutoMovieVector2[])[] = [
      [
        { x: 1, y: 1 },
        { x: 2.5, y: 1 },
        { x: 2.5, y: 3 },
        { x: 1, y: 3 },
      ],
      [
        { x: 3.5, y: 1 },
        { x: 5, y: 1 },
        { x: 5, y: 3 },
        { x: 3.5, y: 3 },
      ],
    ];
    const region = triangulateRegion(outer, holes, "frame");
    assert.ok(region.success);
    const triCount: number = region.value.triangles.length / 3;
    const merged: IAutoMovieVector2[][] = mergeConvexPolygons(
      region.value.points,
      region.value.triangles,
    );
    assert.ok(merged.length < triCount, `${merged.length} < ${triCount}`);
    let totalArea: number = 0;
    for (const poly of merged) {
      assert.ok(poly.length >= 3);
      for (let i: number = 0; i < poly.length; ++i) {
        assert.ok(
          planarCross(
            poly[i]!,
            poly[(i + 1) % poly.length]!,
            poly[(i + 2) % poly.length]!,
          ) >= 0,
        );
      }
      totalArea += polygonArea(poly);
    }
    // 6*4 - 2*(1.5*2) = 18
    assert.ok(Math.abs(totalArea - 18) < 1e-12, `${totalArea}`);
  });
});
