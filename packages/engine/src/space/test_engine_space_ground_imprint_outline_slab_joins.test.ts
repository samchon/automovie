import { AutoMovieEngineGroundImprint } from "@automovie/engine";
import type {
  IAutoMovieMotionGround,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Separate spans at a shared slab edge contribute only overlapping interior vertices.
 *
 * Scenarios:
 * 1. Lower both separated spans at each of the first two slab joins.
 * 2. Lower the continuing span at the last join and leave the ending span's rim at grade.
 * 3. Keep the notch at grade and interpolate at the step in the upper span.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies multiple joins, the free rim and the interpolated step.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares a real ground imprint and samples its height on a lattice and between vertices.
 * @evidence contracts/development/testing.md#independent-expectations The four slab areas total 134 square metres, giving 0.2 m of penetration at the stated load. The upper step interpolates halfway from grade to the interior depth.
 */
export function test_engine_space_ground_imprint_outline_slab_joins(): void {
  const ring: readonly (readonly [number, number])[] = [
    [-8, -6],
    [8, -6],
    [8, -2],
    [-2, -2],
    [-2, 2],
    [6, 2],
    [6, 6],
    [2, 6],
    [2, 5],
    [-8, 5],
  ];
  const result = AutoMovieEngineGroundImprint.prepare({
    ground: { height: (): number => 1 },
    material: {
      compliance: 0.01,
      compression: 1,
      depth: 0.5,
      repose: 45,
      spacing: 1,
    },
    contacts: [
      {
        start: 1,
        end: 2,
        load: 2680,
        outline: (): IAutoMovieVector3[] =>
          ring.map(([x, z]): IAutoMovieVector3 => ({ x, y: 1, z })),
      },
    ],
  });
  if (!result.success) throw new Error(result.fix);
  const pressed: IAutoMovieMotionGround = result.value.at(1);
  const expected: readonly (readonly [number, number, number])[] = [
    [-2, -4, 0.8],
    [-2, 3, 0.8],
    [2, -4, 0.8],
    [2, 3, 0.8],
    [6, -4, 0.8],
    [6, 4, 1],
    [-2, 0, 1],
    [2.5, 5, 0.9],
  ];
  TestValidator.predicate("penetration uses the complete concave area", () =>
    nclose(result.value.prints[0]!.depth, 0.2, 1e-12),
  );
  for (const [x, z, height] of expected)
    TestValidator.predicate(`imprint height at (${x}, ${z})`, () =>
      nclose(pressed.height(x, z), height, 1e-12),
    );
}
