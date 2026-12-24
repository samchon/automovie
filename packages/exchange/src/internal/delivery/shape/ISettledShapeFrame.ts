import type { AutoMovieExport } from "../../../export";

/** The master of an edit with only what its parts can take. */
export interface ISettledShapeFrame {
  /** Positions as the edit states them. */
  readonly positions: Float64Array;

  /** Normals of all vertices, or null when delivery has to derive them. */
  readonly normals: Float64Array | null;

  /** Deltas by slot. One that does not fit the master moves nothing. */
  readonly morphDeltas: readonly AutoMovieExport.IShapeDelta[];
}
