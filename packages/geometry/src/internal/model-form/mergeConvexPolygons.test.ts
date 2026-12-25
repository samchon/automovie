import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector2, IAutoMovieVector3 } from "@automovie/interface";

import { exposedFaces } from "./exposedFaces";
import { extrudedForms } from "./extrudedForms";
import { mergeConvexPolygons } from "./mergeConvexPolygons";

function polygonArea3D(loop: readonly IAutoMovieVector3[]): number {
  const a: IAutoMovieVector3 = loop[0]!;
  let area: number = 0;
  for (let i: number = 2; i < loop.length; ++i) {
    const b: IAutoMovieVector3 = loop[i - 1]!;
    const c: IAutoMovieVector3 = loop[i]!;
    const ux: number = b.x - a.x;
    const uy: number = b.y - a.y;
    const uz: number = b.z - a.z;
    const vx: number = c.x - a.x;
    const vy: number = c.y - a.y;
    const vz: number = c.z - a.z;
    const cx: number = uy * vz - uz * vy;
    const cy: number = uz * vx - ux * vz;
    const cz: number = ux * vy - uy * vx;
    area += 0.5 * Math.sqrt(cx * cx + cy * cy + cz * cz);
  }
  return area;
}

describe("mergeConvexPolygons T-junction preservation", () => {
  test("never merges across a collinear interior-adjacent corner on an L-shaped polygon", () => {
    // Vertices 1=(0.2,0), 3=(0.1,0.1), 5=(0,0.2) are collinear; merging [0,1,3]
    // and [0,3,5] across diagonal (0,3) would strip vertex 3 in prismCell and
    // create a T-junction against [1,2,3] and [3,4,5].
    const board: readonly IAutoMovieVector2[] = [
      { x: 0, y: 0 },
      { x: 0.2, y: 0 },
      { x: 0.2, y: 0.1 },
      { x: 0.1, y: 0.1 },
      { x: 0.1, y: 0.2 },
      { x: 0, y: 0.2 },
    ];
    const triangles: readonly number[] = [
      0, 1, 3,
      0, 3, 5,
      1, 2, 3,
      3, 4, 5,
    ];
    const merged: IAutoMovieVector2[][] = mergeConvexPolygons(board, triangles);
    assert.equal(merged.length, 2);

    const forms = extrudedForms({
      type: "extrusion",
      depth: 0.5,
      outer: board,
    });
    const exposed = exposedFaces(forms);
    let totalExposedArea: number = 0;
    for (const face of exposed) totalExposedArea += polygonArea3D(face.loop);
    // Perimeter 0.8 * depth 0.5 + 2 caps of 0.03 = 0.46 m^2 (all internal faces cancel).
    assert.ok(
      Math.abs(totalExposedArea - (0.8 * 0.5 + 2 * 0.03)) < 1e-14,
      `exposed area ${totalExposedArea}`,
    );
  });

  test("still merges collinear exterior-only corners along a straight outer boundary", () => {
    // Two adjacent unit squares sharing vertical edge (1,0)-(1,1) with collinear
    // exterior top/bottom edges merge cleanly into one 2x1 rectangle.
    const points: readonly IAutoMovieVector2[] = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 2, y: 0 },
      { x: 2, y: 1 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ];
    const triangles: readonly number[] = [
      0, 1, 4,
      0, 4, 5,
      1, 2, 3,
      1, 3, 4,
    ];
    const merged: IAutoMovieVector2[][] = mergeConvexPolygons(points, triangles);
    assert.equal(merged.length, 1);
  });
});
