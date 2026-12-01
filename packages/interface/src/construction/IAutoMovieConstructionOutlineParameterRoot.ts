/** The `type: "root"` variant of `IAutoMovieConstructionOutlineParameter`. */
export interface IAutoMovieConstructionOutlineParameterRoot {
  /** Signed root distance: +sqrt(s-pole) at a bottom, -sqrt(pole-s) at a top. */
  type: "root";

  /** Parameter endpoint station, metres. */
  pole: number;

  /** Which end bounds the parameter domain. */
  end: "bottom" | "top";
}
