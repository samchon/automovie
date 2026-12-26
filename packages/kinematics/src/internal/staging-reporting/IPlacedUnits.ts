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

  /**
   * Optional conservative upper bound on world-space surface speed (m/s) of a unit
   * over `[from, to]`, enabling conservative-advancement stepping in `samplePlaced`.
   */
  readonly maxSpeed?: (unit: number, from: number, to: number) => number;

  /**
   * Optional call-scoped speed reader for one active `[from, to]` span, sharing per-span
   * link travel bounds (and already-evaluated `places` at `from`) across all units queried
   * in that step without cross-call caching.
   */
  readonly prepareSpeedSpan?: (
    from: number,
    to: number,
    placesAtFrom?: Float64Array,
  ) => (unit: number) => number;
}
