import type { IAutoMovieHumanConicSection } from "@automovie/interface";

/**
 * One conic family's memoized section resolver: the pure resolution of a
 * station into its chain, cached so that repeated reads of one station — the
 * probe lofts' and the final part's overlapping station lists and refinement
 * midpoints — resolve once.
 *
 * The cache is valid across a family's reliefs-stripped probe builds and its
 * full build because resolution reads only `knots`, `values`, `layout` and
 * `curvatureMatch`, never `reliefs`. A hit returns the identical chain
 * instance, so every derived outline knot is bit-identical to an unmemoized
 * build.
 */
export interface IHumanConicLoftResolver {
  /**
   * The family's resolved section chain at one station, mm. Repeated calls
   * at one station return the identical instance.
   */
  resolve(station: number): IAutoMovieHumanConicSection.IChain;

  /** Stations presented to `resolve`, hits included. */
  reads: number;

  /** Of those reads, the stations already resolved. */
  hits: number;
}
