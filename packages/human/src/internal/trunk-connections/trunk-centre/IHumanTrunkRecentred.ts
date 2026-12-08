import type {
  IAutoMovieHumanConicRecentre,
  IAutoMovieHumanConicSection,
  IAutoMovieViewAxis,
} from "@automovie/interface";

/** A conic family re-expressed about a derived centre line. */
export interface IHumanTrunkRecentred {
  /** Origin shift from the base path at each knot, in the section chart, mm. */
  readonly line: IAutoMovieHumanConicRecentre.ILine;
  /** Family station knots, mm. */
  readonly knots: readonly number[];
  /** Family section layout. */
  readonly layout: IAutoMovieHumanConicSection.ILayout;
  /** Knot values by section field then knot, about the origin line. */
  readonly values: number[][];
  /** Base path moved onto the origin line, preserving section planes and chart axes. */
  readonly axis: IAutoMovieViewAxis.IAxis;
}
