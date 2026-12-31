/**
 * A place on a site's surface, measured along the surface from the site's
 * origin. {@link unit} says whether the numbers are metres or shares of the
 * surface.
 *
 * On an edge or a curve only `along` counts. A place beyond the end of the surface is
 * a finding. On an edge or a curve the nearest end is read in its place, on any other
 * surface the origin of the site.
 */
export interface IAutoMovieSurfacePlace {
  /** Along the edge or curve, or along the site's `+X` on a patch. */
  readonly along: number;

  /** Along the site's `+Z` on a patch. Absent, 0. */
  readonly across?: number;

  /**
   * What `along` and `across` count. Absent, `"metre"`.
   *
   * A `"metre"` place keeps its distance when the surface grows, such as 0.2 m
   * from the origin of a table of any length.
   *
   * A `"share"` place keeps its relation to the edges. Each number is a share of
   * the distance from the site's origin to where the surface ends in the
   * direction of its sign: `1` reaches the end toward `+`, `-1` the end toward
   * `-`, `0` stays at the origin and `0.5` lies halfway to the end. So
   * `along: -1` to `along: 1` runs from edge to edge on a surface of any size,
   * and reversing the site's axis reverses the way. On a patch, `along` is
   * measured on the line through the origin along `X` and `across` on the line
   * through the origin along `Z`. A direction in which the surface has no end,
   * such as around a round side, has no share and is a finding.
   */
  readonly unit?: "metre" | "share";
}
