import type { IAutoMovieVector3 } from "@automovie/interface";

import { cross } from "../../vectors/vector3/cross";
import { length } from "../../vectors/vector3/length";
import { normalize } from "../../vectors/vector3/normalize";
import { BASIS_AXES } from "./BASIS_AXES";
import { alignedBasis } from "./alignedBasis";

/**
 * Replace each collapsed (null) column of a unit basis with its orthonormal
 * completion.
 *
 * Keeps every present column.
 */
export function completeBasis(
  columns: readonly (IAutoMovieVector3 | null)[],
): IAutoMovieVector3[] {
  const present: number[] = [0, 1, 2].filter(
    (axis: number): boolean => columns[axis] !== null,
  );
  if (present.length === 3) return columns as IAutoMovieVector3[];
  if (present.length === 2) {
    const missing: number = 3 - present[0]! - present[1]!;
    const next: IAutoMovieVector3 = columns[(missing + 1) % 3]!;
    const after: IAutoMovieVector3 = columns[(missing + 2) % 3]!;
    const normal: IAutoMovieVector3 = cross(
      next,
      after,
    );
    // Parallel survivors span one direction only, like a single survivor.
    if (length(normal) === 0)
      return alignedBasis((missing + 1) % 3, next);
    const completed: IAutoMovieVector3[] =
      columns.slice() as IAutoMovieVector3[];
    completed[missing] = normalize(normal);
    return completed;
  }
  if (present.length === 1)
    return alignedBasis(present[0]!, columns[present[0]!]!);
  return BASIS_AXES.slice();
}
