import type { IAutoMovieExportObservation } from "@automovie/interface";

/** A written coordinate set with its rounding. */
export interface IGltfCoordinates {
  readonly accessor: number;
  readonly evidence: readonly IAutoMovieExportObservation[];
}
