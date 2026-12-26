import type { IAutoMovieGeometryError } from "@automovie/interface";

import type { solidCyclePhaseIndex } from "./solidCyclePhaseIndex";

/** Cycle-invariant values; the caller keeps coordinates and kind. */
export interface ISolidCyclePrepared {
  /** Lowest and highest unwrapped v of a hole or an island (`span`). */
  span?: [number, number];
  /** Lowest and highest station coordinate u of a hole or an island. */
  uBounds?: [number, number];
  /**
   * Six values per segment in chart order: start and end phases, turn,
   * lifted midpoint, start station and station difference.
   */
  ends?: Float64Array;
  /** Candidate offsets in ends for rays within a period of the origin. */
  candidates?: ReturnType<typeof solidCyclePhaseIndex>;
  /** One crossing per phase where the prepared polyline is single-valued. */
  singleCrossings?: Map<number, number>;
  /**
   * Per winding segment, whether both vertices lie on the exact curve.
   *
   * See `IAutoMovieSolidCycle.ICycle.along`.
   */
  on?: (boolean | undefined)[];
  /** Findings of lazily checked segments when the atlas has no preparation result. */
  endpointWarnings?: (readonly IAutoMovieGeometryError[] | undefined)[];
}
