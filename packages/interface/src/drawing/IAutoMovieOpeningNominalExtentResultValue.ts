/** The `IResult`. */
export interface IAutoMovieOpeningNominalExtentResultValue {
  /**
   * Profile uses the opening's own face-local void hull; fill uses placed
   * filling-element triangles only when no profile exists.
   */
  basis: "profile" | "fill";

  /**
   * Six-decimal metres: face-local x span for profile, or max(world X span,
   * world Z span) for fill.
   */
  width: number;

  /**
   * Six-decimal metres: face-local y span for profile, or world Y span for
   * fill.
   */
  height: number;
}
