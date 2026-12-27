import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieSingularDecomposition } from "@automovie/interface";

import { lengthOf } from "../least-work/lengthOf";

/**
 * Decompose rows by their directions alone, since a row holds the same whatever its unit is.
 *
 * @param rows At least one row, none of them zero.
 */
export function decomposeDirections(
  rows: readonly Float64Array[],
): IAutoMovieSingularDecomposition {
  const width: number = rows[0]!.length;
  return AutoMovieGeometryMath.decomposeSingularMatrix(
    rows.map((row) => {
      const length: number = lengthOf(row);
      return Array.from(row, (share) => share / length);
    }),
    { maxEntries: Math.max(rows.length, width) * width, maxSweeps: 64 },
  );
}
