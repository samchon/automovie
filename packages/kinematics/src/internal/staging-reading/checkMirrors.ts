import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieStagingCycle } from "@automovie/interface";

import type { IReading } from "./IReading";
import { findMirror } from "./findMirror";

/** Name each symmetry through which some statements are read and that its body does not have. */
export function checkMirrors(
  reading: IReading,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  symmetries: readonly IAutoMovieStagingCycle.ISymmetry[] = [],
): void {
  for (const [index, symmetry] of symmetries.entries())
    findMirror(reading, [...segments, "symmetries", index], symmetry);
}
