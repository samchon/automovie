import type { IAutoMovieTrack } from "@automovie/interface";

import type { IFrameRates } from "../least-work/IFrameRates";

/** What bounds a recording between two of its samples. */
export interface ISourceRates {
  /** The four numbers of a rotation as a turn. */
  readonly turn: (track: IAutoMovieTrack) => Float64Array;

  /**
   * A link as it is seen from another one above it.
   *
   * @param from Number of that link, -1 for the world.
   */
  readonly link: (link: number, from: number) => IFrameRates;
}
