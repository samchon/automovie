import type { IHumanModeAStationDomain } from "./IHumanModeAStationDomain";

/**
 * The fixed master topology at the reference bake: the invariant vertex
 * positions and material coordinates every slider update re-evaluates.
 *
 * The arrays are exactly the prepared skin surface's records
 * (`IAutoMovieConstructionRealization.IMesh` after unattached-vertex
 * copying): positions in metres in the figure frame, and per vertex the
 * owner surface index, the station normalized into [0, 1] over that owner's
 * observed domain, and the phase in radians. Vertex connectivity, skin
 * weights and these coordinates stay invariant across shape edits; only the
 * positions are re-evaluated.
 */
export interface IHumanModeAMaster {
  /** Rest vertex positions, metres, packed xyz. */
  positions: ArrayLike<number>;

  /**
   * Per-vertex material coordinates, packed `[owner, station, phase]`: the
   * index into `owners` of the surface face that evaluates the vertex, its
   * station normalized into [0, 1] over the owner's observed millimetre
   * domain at the bake, and its phase in radians on that face.
   */
  coordinates: ArrayLike<number>;

  /** The surface faces' names by owner index. */
  owners: readonly string[];

  /**
   * Optional per-owner observed millimetre station domains captured before
   * `[0, 1]` normalization. When present, Mode A uses these exact bounds
   * whenever an owner spec omits an explicit `domain`.
   */
  stationDomains?:
    | ReadonlyMap<string, IHumanModeAStationDomain>
    | Readonly<Record<string, IHumanModeAStationDomain>>;
}
