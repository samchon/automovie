import type { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { IHumanContactTrace } from "./IHumanContactTrace";

/** One owned placement. Keep its buffers immutable until the last trace. */
export interface IHumanContactInspection {
  readonly kind: "placed";
  readonly positions: Float64Array;
  /** Placement time including position readback, in milliseconds. */
  readonly placement: number;
  readonly model: IAutoMovieInspectionDiagnostics.IModel;
  readonly measurement: AutoMovieGeometryMeshInspectionOperations.IRegionContactMeasurement;
  /**
   * Resolve a combined triangle ordinal of this placement. Supply edited
   * rest-space body normals only for comparison on unchanged body geometry.
   */
  trace(triangle: number, bodyNormals?: ArrayLike<number>): IHumanContactTrace;
}
