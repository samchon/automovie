import type { IAutoMovieExportObservation } from "@automovie/interface";

import type { ISurfaceMoment } from "./ISurfaceMoment";

/** The samples of a surface that are written, and the distance of the others from them. */
export interface ISurfaceMotion {
  /** Written samples in order. The first is the base shape. */
  readonly kept: readonly ISurfaceMoment[];

  /** Greatest differences over all samples that are not written. Empty for none. */
  readonly evidence: readonly IAutoMovieExportObservation[];
}
