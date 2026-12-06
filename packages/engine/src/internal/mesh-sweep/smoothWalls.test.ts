import type { IAutoMovieMesh, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ISweepMeshRing } from "./ISweepMeshRing";
import { smoothWalls } from "./smoothWalls";

/** A unit square ring, counter-clockwise from +z, raised to `z`. */
function square(z: number, along: number): ISweepMeshRing {
  const plan: { x: number; y: number }[] = [
    { x: 0.5, y: -0.5 },
    { x: 0.5, y: 0.5 },
    { x: -0.5, y: 0.5 },
    { x: -0.5, y: -0.5 },
  ];
  return {
    frame: {
      origin: { x: 0, y: 0, z },
      x: { x: 1, y: 0, z: 0 },
      y: { x: 0, y: 1, z: 0 },
      normal: { x: 0, y: 0, z: 1 },
    },
    along,
    winding: [1],
    plan: {
      points: plan,
      sourceIndices: [0, 1, 2, 3],
      rings: [{ start: 0, count: 4 }],
      area: 1,
    },
    points: plan.map(
      (p: { x: number; y: number }): IAutoMovieVector3 => ({ x: p.x, y: p.y, z }),
    ),
  };
}

describe("smoothWalls", () => {
  test("shares each ring point and repeats the seam point with the closing UV", () => {
    const mesh: IAutoMovieMesh = smoothWalls([square(0, 0), square(2, 2)]);
    // Two rings of four points plus a repeated seam point each.
    assert.equal(mesh.positions.length, 3 * 10);
    assert.deepEqual(mesh.positions.slice(0, 3), mesh.positions.slice(12, 15));
    assert.deepEqual(mesh.positions.slice(15, 18), [0.5, -0.5, 2]);
    assert.deepEqual(mesh.uvs, [
      0, 0, 1, 0, 2, 0, 3, 0, 4, 0, 0, 2, 1, 2, 2, 2, 3, 2, 4, 2,
    ]);
    // Each step's quad: far head, near head, near tail; far head, near tail,
    // far tail, with the far ring five vertices on.
    assert.deepEqual(
      mesh.indices,
      [0, 1, 2, 3].flatMap((s: number): number[] => [
        s + 5,
        s,
        s + 1,
        s + 5,
        s + 1,
        s + 6,
      ]),
    );
    assert.equal(mesh.skin, null);
  });

  test("gives the seam copies one smooth outward corner normal", () => {
    const mesh: IAutoMovieMesh = smoothWalls([square(0, 0), square(2, 2)]);
    // A vertex normal sums its incident triangles' unnormalized normals, each
    // 2 m^2 here. At the corner (0.5, -0.5) the near copies 0 and 4 meet one
    // +x triangle and two -y triangles: (2, -4, 0). The far copies 5 and 9
    // meet two +x triangles and one -y triangle: (4, -2, 0).
    const near: number[] = [1 / Math.sqrt(5), -2 / Math.sqrt(5), 0];
    const far: number[] = [2 / Math.sqrt(5), -1 / Math.sqrt(5), 0];
    for (const [v, corner] of [
      [0, near],
      [4, near],
      [5, far],
      [9, far],
    ] as const)
      assert.ok(
        mesh
          .normals!.slice(3 * v, 3 * v + 3)
          .every(
            (n: number, k: number): boolean => Math.abs(n - corner[k]!) <= 1e-12,
          ),
        `vertex ${v}: ${mesh.normals!.slice(3 * v, 3 * v + 3)}`,
      );
  });
});
