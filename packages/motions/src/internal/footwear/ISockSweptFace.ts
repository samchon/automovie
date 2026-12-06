import type { IAutoMoviePropBox } from "@automovie/interface";

import type { ISockFaceProbe } from "./ISockFaceProbe";

/** The swept face's exact contact geometry at its placement. */
export interface ISockSweptFace {
  /** The face hull's exact contact geometry. */
  geometry: ISockFaceProbe["geometry"];

  /** The face hull's bounds at its placement. */
  bounds: IAutoMoviePropBox;
}
