import type { AutoMoviePhysicsClearancePreparing } from "@automovie/physics";

/** Units of solids with their movement, as a reading of distances takes them. */
export interface IPlacedUnits {
  readonly bodies: AutoMoviePhysicsClearancePreparing.IPrepared;

  /** Number of each unit among the links in `bodies`. */
  readonly slots: readonly number[];

  /** Why a unit has no known way over the time, or `null`. */
  readonly missing: readonly (string | null)[];

  /** Write the places of all links at one second. */
  readonly place: (second: number, out: Float64Array) => void;

  /** Seconds of the interval at which a curve has a knot, rising. */
  readonly knots: Float64Array;
}
