import type { IAutoMovieVector3 } from "@automovie/interface";

import { cross } from "../../vectors/vector3/cross";

/** Cross the two columns that cyclically follow `axis`. */
export function crossBasisColumn(
  columns: readonly (IAutoMovieVector3 | null)[],
  axis: number,
): IAutoMovieVector3 {
  return cross(
    columns[(axis + 1) % 3]!,
    columns[(axis + 2) % 3]!,
  );
}
