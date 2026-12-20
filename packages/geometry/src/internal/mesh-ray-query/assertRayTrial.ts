import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
const overflowsBinary64 = AutoMovieGeometryMath.overflowsBinary64;

/*
 * Detects overflow of this code's own intersection arithmetic, not an invalid
 * input. Three values per call keep the hot loop free of array allocation.
 */
export function assertRayTrial(
  a: number,
  b: number,
  c: number,
  triangle: number,
): void {
  if (
    overflowsBinary64(a) ||
    overflowsBinary64(b) ||
    overflowsBinary64(c)
  )
    throw new Error(
      `Ray casting arithmetic overflows for triangle ${triangle}.`,
    );
}
