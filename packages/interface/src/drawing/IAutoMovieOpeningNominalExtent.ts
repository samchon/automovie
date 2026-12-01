import type { IAutoMovieOpeningNominalExtentResultValue } from "./IAutoMovieOpeningNominalExtentResultValue";

/** Opening size with its profile-or-fill measurement provenance. */
export namespace IAutoMovieOpeningNominalExtent {
  /**
   * The nominal width and height of one opening, and what they were measured
   * from, or `null` when nothing in the design sizes it.
   *
   * The opening's own void wins: it is the only record that describes the hole,
   * and its size is the hull the wall kernel cuts (`basis: "profile"`). Without
   * one, the filling element's world extent stands in (`basis: "fill"`), which
   * is the leaf and not the hole, so every caller labels it. An opening with
   * neither, or whose fill has no environment-owned model or no triangles, is
   * `null`. The drawing and the schedule both read this, so a sheet and a
   * schedule cannot size one opening two ways.
   *
   * A non-null result is a fresh mutable value rounded to six decimals with
   * negative zero normalized. The supplied design index must match a validated
   * environment; lookup/geometry and numerical premises are not certified by a
   * non-null result.
   */
  export type IResult = IAutoMovieOpeningNominalExtentResultValue | null;
}
