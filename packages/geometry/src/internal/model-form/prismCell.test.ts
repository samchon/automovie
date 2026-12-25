import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector2, IAutoMovieVector3 } from "@automovie/interface";

import { orient2d } from "../binary64/orient2d";
import { triangulateRegion } from "../planar-region/triangulateRegion";
import { convexCell } from "./convexCell";
import { extrudedForms } from "./extrudedForms";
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
        const a: IAutoMovieVector2 = poly[i]!;
        const b: IAutoMovieVector2 = poly[(i + 1) % poly.length]!;
        const c: IAutoMovieVector2 = poly[(i + 2) % poly.length]!;
        assert.ok(orient2d(a.x, a.y, b.x, b.y, c.x, c.y) >= 0);
      }
      totalArea += polygonArea(poly);
    }
    // 6*4 - 2*(1.5*2) = 18
    assert.ok(Math.abs(totalArea - 18) < 1e-12, `${totalArea}`);
  });

  test("mergeConvexPolygons refuses a subtly reflex corner where uncertified cross rounds to zero", () => {
    const e: number = Number.EPSILON;
    // prev=(0,0), curr=(1,1+e), next=(2+2e,2+4e) has exact orient2d = -2e^2 < 0.
    const points: readonly IAutoMovieVector2[] = [
      { x: 0, y: 0 },
      { x: 1, y: 1 + e },
      { x: 2 + 2 * e, y: 2 + 4 * e },
      { x: 0, y: 4 },
    ];
    // Two CCW triangles sharing diagonal (1, 3): [0, 1, 3] and [1, 2, 3].
    const triangles: readonly number[] = [0, 1, 3, 1, 2, 3];
    const merged: IAutoMovieVector2[][] = mergeConvexPolygons(points, triangles);
    // Merging across (1, 3) would form the reflex corner (0, 1, 2), so both triangles stay separate.
    assert.equal(merged.length, 2);
  });

  test("prismCell and extrudedForms keep valid large prisms without fourth-order overflow", () => {
    const side: number = 1e80;
    const depth: number = 1e80;
    const outer: readonly IAutoMovieVector2[] = [
      { x: 0, y: 0 },
      { x: side, y: 0 },
      { x: side, y: side },
      { x: 0, y: side },
    ];
    const cell = prismCell(outer, depth);
    assert.ok(cell !== null);
    assert.ok(Number.isFinite(cell.volume) && cell.volume > 0);
    assert.ok(Math.abs(cell.volume - 1e240) / 1e240 < 1e-12);
    const expectedUnit: number = (side * side + depth * depth) / 12;
    assert.ok(Math.abs(cell.unit.x - expectedUnit) / expectedUnit < 1e-12);
    assert.ok(Math.abs(cell.unit.y - expectedUnit) / expectedUnit < 1e-12);
    assert.ok(Math.abs(cell.unit.z - expectedUnit) / expectedUnit < 1e-12);

    const forms = extrudedForms({ type: "extrusion", outer, depth });
    assert.equal(forms.length, 1);
    assert.ok(Math.abs(forms[0]!.volume - 1e240) / 1e240 < 1e-12);
  });
});
