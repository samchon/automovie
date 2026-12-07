import type { IAutoMovieResolveZoneWhereValue } from "./IAutoMovieResolveZoneWhereValue";

/** Position selection within a named floor zone, consumed by the zone resolution. */
export namespace IAutoMovieResolveZone {
  /**
   * The point of a zone a move goes to: a named landmark, or the zone's centre
   * moved toward a bearing by a share of its radius, so a scene names where to
   * go and the set decides the coordinates.
   */
  export type IWhere = string | IAutoMovieResolveZoneWhereValue;
}
