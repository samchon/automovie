import { AutoMovieEngineConstruction } from "@automovie/engine";
import type {
  AutoMovieVector2Tuple,
  IAutoMovieResult,
  IAutoMovieSolidMeshPlan,
} from "@automovie/interface";
import { TestValidator } from "../../../../tooling/test-runner/src/support/TestValidator";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * `AutoMovieEngineConstruction.insertSolidMeshPoints` inserts grid points that
 * lie on an existing diagonal up to the rounding of their charts without
 * leaving a triangle of collinear points.
 *
 * Fixture: two triangles share the diagonal from `a` to `b`, eight grid steps
 * along and four across a face's chart grid (0.15417 mm by 0.060415 rad, the
 * nose's under the -Z nostril). The grid points two, four and six steps along
 * it lie on it in exact arithmetic; rounded, the exact orientation signs put
 * the first and third on one side and the second on the other.
 *
 * Scenarios:
 *
 * 1. The fixture's points are strictly off the diagonal by their represented
 *    signs, alternating sides, as the grid stored them.
 * 2. Insertion succeeds and covers the two triangles' area once.
 * 3. No triangle has all three corners on the line through `a` and `b`, and no
 *    triangle keeps the diagonal itself.
 */
export function test_engine_geometry_solid_mesh_insert_collinear(): void {
  const a: AutoMovieVector2Tuple = [20.916666666666668, 2.7791011935602015];
  const b: AutoMovieVector2Tuple = [22.15, 2.5374402202071407];
  const onLine: AutoMovieVector2Tuple[] = [
    [21.225, 2.7186859502219365],
    [21.533333333333335, 2.6582707068836706],
    [21.84166666666667, 2.5978554635454056],
  ];
  const vertices: Map<number, Readonly<AutoMovieVector2Tuple>> = new Map([
    [0, a],
    [1, b],
    [2, [22.15, 2.9]],
    [3, [20.916666666666668, 2.4]],
    ...onLine.map(
      (point: AutoMovieVector2Tuple, k: number): [number, AutoMovieVector2Tuple] => [
        4 + k,
        point,
      ],
    ),
  ]);
  TestValidator.equals(
    "the grid points stand off the diagonal by rounding, alternating sides",
    onLine.map((point: AutoMovieVector2Tuple): number =>
      AutoMovieEngineConstruction.orientSolidChart(a, b, point),
    ),
    [1, -1, 1],
  );

  const triangles: IAutoMovieSolidMeshPlan.ITriangle[] = [
    { vertices: [0, 1, 2], lifts: [0, 0, 0] },
    { vertices: [1, 0, 3], lifts: [0, 0, 0] },
  ];
  const area = (triangle: IAutoMovieSolidMeshPlan.ITriangle): number => {
    const [p, q, r] = triangle.vertices.map(
      (id: number): Readonly<AutoMovieVector2Tuple> => vertices.get(id)!,
    ) as [AutoMovieVector2Tuple, AutoMovieVector2Tuple, AutoMovieVector2Tuple];
    return (
      ((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])) / 2
    );
  };
  const inserted: IAutoMovieResult<IAutoMovieSolidMeshPlan.ITriangle[]> =
    AutoMovieEngineConstruction.insertSolidMeshPoints(
      vertices,
      [],
      triangles,
      (): boolean => true,
    );
  if (!inserted.success) throw new Error(inserted.reason);
  TestValidator.equals("every point is inserted", inserted.value.length, 8);
  TestValidator.predicate(
    "the insertion covers the two triangles once",
    nclose(
      inserted.value.reduce(
        (sum: number, triangle: IAutoMovieSolidMeshPlan.ITriangle): number =>
          sum + area(triangle),
        0,
      ),
      triangles.reduce(
        (sum: number, triangle: IAutoMovieSolidMeshPlan.ITriangle): number =>
          sum + area(triangle),
        0,
      ),
    ),
  );
  const line: Set<number> = new Set([0, 1, 4, 5, 6]);
  TestValidator.predicate(
    "no triangle joins three points of the line",
    inserted.value.every(
      (triangle: IAutoMovieSolidMeshPlan.ITriangle): boolean =>
        !triangle.vertices.every((id: number): boolean => line.has(id)),
    ),
  );
  TestValidator.predicate(
    "the diagonal is split",
    inserted.value.every(
      (triangle: IAutoMovieSolidMeshPlan.ITriangle): boolean =>
        !(triangle.vertices.includes(0) && triangle.vertices.includes(1)),
    ),
  );
}
