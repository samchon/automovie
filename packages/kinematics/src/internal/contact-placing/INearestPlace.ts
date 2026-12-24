import type { IAutoMovieStagingOpponent } from "@automovie/interface";

import type { IPlanePoint } from "./IPlanePoint";

/** The allowed place that is nearest to a wanted one. */
export interface INearestPlace extends IPlanePoint {
  /** Metres from the wanted place. */
  readonly moved: number;

  /** What the wanted place breaks, or `null` when it is allowed itself. */
  readonly by: IAutoMovieStagingOpponent | null;
}
