import type { IAutoMovieBicubicAtlasTessellation64 } from "../mesh/IAutoMovieBicubicAtlasTessellation64";

/**
 * Admitted explicit binding or transported restriction for an otherwise unbound
 * complete-edge peer. Explicit records are borrowed; transported records are
 * new.
 */
export type IAutoMoviePrepareBicubicAtlasBoundary64Binding =
  IAutoMovieBicubicAtlasTessellation64.IBoundaryBinding &
    IAutoMoviePrepareBicubicAtlasBoundary64Binding.ISharedFan;

/** Named supplemental values of the prepared record. */
export namespace IAutoMoviePrepareBicubicAtlasBoundary64Binding {
  /** Key of the normal fan that sides with the same control ids share. */
  export interface ISharedFan {
    /**
     * Canonically oriented comma-separated four-control-ID tuple of a
     * transported binding; absent for explicitly authored bindings.
     */
    controls?: string;
  }
}
