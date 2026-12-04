import { AutoMovieEngineGeometry } from "@automovie/engine";
import { TestValidator } from "../../../../test/src/support/TestValidator";

import { closestTriangleDistanceSquaredOracle } from "../../../../test/src/features/internal/closestTriangleDistanceSquaredOracle";
import { nclose } from "../../../../test/src/features/internal/predicates";

/**
 * `createSignedMeshQuery` measures the distance to a triangle across
 * all seven Voronoi regions, checked against an exhaustive oracle.
 *
 * Triangle: A (0,0,0), B (2,0,0), C (0,2,0), an open surface.
 *
 * Scenarios:
 *
 * 1. Each vertex region (points (-1,-1,1), (3,-1,1), (-1,3,1)) is 3 squared metres
 *    away: one metre in each of two planar axes and in height.
 * 2. The edge regions AB (1,-1,1) and AC (-1,1,1) are 2 squared metres away; BC
 *    (2,2,1) is 3.
 * 3. A point above the face (0.5,0.5,1) is 1 and one on it (0.5,0.5,0) is 0. The
 *    query and the oracle agree on each.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names all seven closest-feature regions and the independently measured squared distances.
 * @evidence contracts/development/testing.md#behavioral-verification Queries the actual open triangle at points assigned to each Voronoi region and compares their distances to the oracle.
 * @evidence contracts/development/testing.md#independent-expectations For the unit offsets around vertices, two planar squares and one vertical square sum to 3. The written edge and interior projections give the remaining values.
 */
export function test_engine_geometry_signed_mesh_triangle(): void {
  const a: number[] = [0, 0, 0];
  const b: number[] = [2, 0, 0];
  const c: number[] = [0, 2, 0];
  const query = AutoMovieEngineGeometry.createSignedMeshQuery(
    {
      positions: [...a, ...b, ...c],
      normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
      uvs: null,
      indices: [0, 1, 2],
      skin: null,
    },
    { boundary: "open" },
  );
  const cases: [string, number[], number][] = [
    ["A", [-1, -1, 1], 3],
    ["B", [3, -1, 1], 3],
    ["AB", [1, -1, 1], 2],
    ["C", [-1, 3, 1], 3],
    ["AC", [-1, 1, 1], 2],
    ["BC", [2, 2, 1], 3],
    ["face", [0.5, 0.5, 1], 1],
    ["surface", [0.5, 0.5, 0], 0],
  ];
  for (const [region, point, expected] of cases) {
    TestValidator.predicate(
      `${region} oracle`,
      nclose(
        closestTriangleDistanceSquaredOracle(point, a, b, c),
        expected,
        1e-12,
      ),
    );
    const distance: number = query(point).distance;
    TestValidator.predicate(
      `${region} query`,
      nclose(distance * distance, expected, 1e-12),
    );
  }
}
