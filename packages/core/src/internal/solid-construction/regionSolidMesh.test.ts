import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSolidMeshConstraints, IAutoMovieSolidMeshPlan } from "@automovie/interface";


import { regionSolidMesh } from "./regionSolidMesh";

describe("regionSolidMesh", () => {
  // Two squares 0-1-4-3 and 1-2-5-4, each split along a diagonal.
  const triangles = [
    { vertices: [0, 1, 4], lifts: [0, 0, 0] },
    { vertices: [0, 4, 3], lifts: [0, 0, 0] },
    { vertices: [1, 2, 5], lifts: [0, 0, 0] },
    { vertices: [1, 5, 4], lifts: [0, 0, 0] },
  ] as unknown as IAutoMovieSolidMeshPlan.ITriangle[];

  test("joins every triangle across sides that are no constraint", () => {
    assert.deepEqual(regionSolidMesh(triangles, []), [0, 0, 0, 0]);
  });

  test("separates regions at a constraint, labelling each by its least triangle", () => {
    const wall: IAutoMovieSolidMeshConstraints.ISegment[] = [{ a: 1, b: 4, turn: 0 }];
    assert.deepEqual(regionSolidMesh(triangles, wall), [0, 0, 2, 2]);
  });

  test("keeps sides apart whose cover turns differ", () => {
    const lifted = [triangles[0]!, { vertices: [4, 1, 6], lifts: [0, 1, 1] }] as unknown as IAutoMovieSolidMeshPlan.ITriangle[];
    assert.deepEqual(regionSolidMesh(lifted, []), [0, 1]);
  });

  test("matches packed integer and string-fallback keys identically for large vertex IDs", (): void => {
    const shift: number = 100_000_000;
    const shifted: IAutoMovieSolidMeshPlan.ITriangle[] = triangles.map(
      (t: IAutoMovieSolidMeshPlan.ITriangle): IAutoMovieSolidMeshPlan.ITriangle => ({
        vertices: [
          t.vertices[0] + shift,
          t.vertices[1] + shift,
          t.vertices[2] + shift,
        ],
        lifts: [t.lifts[0], t.lifts[1], t.lifts[2]],
      }),
    );
    const wall: IAutoMovieSolidMeshConstraints.ISegment[] = [
      { a: 1, b: 4, turn: 0 },
    ];
    const shiftedWall: IAutoMovieSolidMeshConstraints.ISegment[] = [
      { a: 1 + shift, b: 4 + shift, turn: 0 },
    ];
    assert.deepEqual(
      regionSolidMesh(shifted, shiftedWall),
      regionSolidMesh(triangles, wall),
    );
    assert.deepEqual(
      regionSolidMesh(shifted, []),
      regionSolidMesh(triangles, []),
    );
  });
});
