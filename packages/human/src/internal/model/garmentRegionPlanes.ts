import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
import type {
  IAutoMovieGarmentCoverage,
  IAutoMovieGarmentWearer,
} from "@automovie/interface";

import { prepareGarmentBounds } from "./prepareGarmentBounds";

/**
 * Evaluate each joint plane at all three corners of a neutral triangle.
 * The last grid entry represents one metre. Its positive scale multiplies
 * the entire affine form, so each homogeneous cut stays exact.
 */
export function garmentRegionPlanes(
  joints: IAutoMovieGarmentWearer["joints"],
  skin: readonly number[],
  part: IAutoMovieGarmentCoverage.IPart,
  bounds: ReturnType<typeof prepareGarmentBounds> = prepareGarmentBounds(
    joints,
    part,
  ),
  grid: readonly bigint[] = AutoMovieGeometryBinary64Operations.finiteBinary64Grid(
    [...skin, 1],
  ),
): Point[] | null {
  if (bounds === null) return null;
  const planes: Point[] = [];
  for (const [x, y, z, offset] of bounds) {
    const constant: bigint = offset * grid[9]!;
    function corner(i: number): bigint {
      return x * grid[i]! + y * grid[i + 1]! + z * grid[i + 2]! + constant;
    }
    planes.push([corner(0), corner(3), corner(6)]);
  }
  return planes;
}

type Point = readonly [bigint, bigint, bigint];
