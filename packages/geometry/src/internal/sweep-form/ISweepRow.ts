import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISweepPlace } from "./ISweepPlace";

/** A ring that has been read. */
export interface ISweepRow {
  /** Share of the spine, or station of the axis. */
  readonly at: number;

  readonly place: ISweepPlace;

  /** The points of the loops where they lie on the form. */
  readonly loops: readonly (readonly IAutoMovieVector3[])[];
}
