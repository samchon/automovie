import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { regionSolidMesh } from "./regionSolidMesh";
import type { IAutoMovieSolidMeshConstraints } from "../../geometry/solid/IAutoMovieSolidMeshConstraints";
import type { IAutoMovieSolidMeshPlan } from "../../geometry/solid/IAutoMovieSolidMeshPlan";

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

  test("handles packed-key boundary (54794157 vs 54794158) and self-loop canonical turns identically", (): void => {
    // 54_794_157 has bound = 54_794_158 (largest packed integer bound); 54_794_158 crosses into string fallback.
    for (const base of [0, 54_794_152, 54_794_153, 54_794_158]) {
      const tris: IAutoMovieSolidMeshPlan.ITriangle[] = triangles.map(
        (
          t: IAutoMovieSolidMeshPlan.ITriangle,
        ): IAutoMovieSolidMeshPlan.ITriangle => ({
          vertices: [
            t.vertices[0] + base,
            t.vertices[1] + base,
            t.vertices[2] + base,
          ],
          lifts: [t.lifts[0], t.lifts[1], t.lifts[2]],
        }),
      );
      const wall: IAutoMovieSolidMeshConstraints.ISegment[] = [
        { a: 1 + base, b: 4 + base, turn: 0 },
      ];
      assert.deepEqual(regionSolidMesh(tris, wall), [0, 0, 2, 2], `base=${base}`);
    }
    // Self-loop edge (a === b): turn +1 and turn -1 represent opposite orientations of the same undirected edge.
    const selfLoopTris: IAutoMovieSolidMeshPlan.ITriangle[] = [
      { vertices: [0, 0, 1], lifts: [0, 1, 0] },
      { vertices: [0, 0, 2], lifts: [1, 0, 0] },
    ];
    assert.deepEqual(regionSolidMesh(selfLoopTris, []), [0, 0]);
    assert.deepEqual(
      regionSolidMesh(selfLoopTris, [{ a: 0, b: 0, turn: -1 }]),
      [0, 1],
    );
  });
});
