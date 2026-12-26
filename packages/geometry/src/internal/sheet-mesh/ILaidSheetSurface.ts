import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ILaidSheetPiece } from "./ILaidSheetPiece";

/** One or more flat sheet pieces meshed into a single surface in 3D space. */
export interface ILaidSheetSurface {
  /** Shared vertices of the meshed sheet surface, metres. */
  readonly points: readonly IAutoMovieVector3[];

  /** Constituting flat pieces with their triangle indices into `points`. */
  readonly pieces: readonly ILaidSheetPiece[];
}
