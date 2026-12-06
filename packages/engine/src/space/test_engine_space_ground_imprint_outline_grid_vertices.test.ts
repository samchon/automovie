import { AutoMovieEngineGroundImprint } from "@automovie/engine";
import type {
  IAutoMovieMotionGround,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Concave imprint height reads the represented lattice vertex at each boundary.
 *
 * Scenarios:
 * 1. Read lower endpoints on the rim and upper endpoints at the first lowered column.
 * 2. Read mixed endpoints, then interpolate along one or both lattice axes.
 * 3. Read the same lowered grid vertex through the ground sample and inspect its normal.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies represented grid endpoints, the rim, interpolation, and the ground sample.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public imprint preparation and reads the held ground at exact and intermediate coordinates.
 * @evidence contracts/development/testing.md#independent-expectations The L-shaped sole covers 28 lattice squares. The given load lowers interior columns by 0.05 m. In the first cell the sole lowers only the upper corner, giving half depth along either adjoining edge and quarter depth at the centre.
 */
export function test_engine_space_ground_imprint_outline_grid_vertices(): void {
  const spacing: number = 0.1;
  const outline: readonly (readonly [number, number])[] = [
    [-4, -4],
    [4, -4],
    [4, -2],
    [-2, -2],
    [-2, 4],
    [-4, 4],
  ];
  const result = AutoMovieEngineGroundImprint.prepare({
    ground: { height: (): number => 1 },
    material: {
      compliance: 0.01,
      compression: 1,
      depth: 0.5,
      repose: 45,
      spacing,
    },
    contacts: [
      {
        start: 1,
        end: 2,
        load: 1.4,
        outline: (): IAutoMovieVector3[] =>
          outline.map(
            ([x, z]): IAutoMovieVector3 => ({
              x: x * spacing,
              y: 1,
              z: z * spacing,
            }),
          ),
      },
    ],
  });
  if (!result.success) throw new Error(result.fix);
  const pressed: IAutoMovieMotionGround = result.value.at(1);
  const rim: number = -4 * spacing;
  // Dividing this represented vertex by spacing rounds below -3.
  const interior: number = -3 * spacing;
  const join: number = -2 * spacing;
  const halfway: number = (rim + interior) / 2;
  const expected: readonly (readonly [number, number, number])[] = [
    [rim, rim, 1],
    [interior, interior, 0.95],
    [interior, join, 0.95],
    [join, interior, 0.95],
    [halfway, interior, 0.975],
    [interior, halfway, 0.975],
    [halfway, halfway, 0.9875],
  ];
  for (const [x, z, height] of expected)
    TestValidator.predicate(`imprint height at (${x}, ${z})`, () =>
      nclose(pressed.height(x, z), height, 1e-12),
    );
  const sample = pressed.sample?.(interior, interior);
  TestValidator.predicate(
    "the ground sample reads the same lowered column",
    () =>
      sample !== undefined &&
      nclose(sample.height, 0.95, 1e-12) &&
      sample.normal === null,
  );
}
