/**
 * A place on a site's surface, measured along the surface from the site's
 * origin.
 *
 * On an edge or a curve only `along` counts. A place beyond the end of the
 * surface is refused.
 */
export interface IAutoMovieSurfacePlace {
  /** Metres along the edge or curve, or along the site's `+X` on a patch. */
  readonly along: number;

  /** Metres along the site's `+Z` on a patch. Absent, 0. */
  readonly across?: number;
}
