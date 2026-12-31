import type { AutoMovieVector3Tuple } from "../primitive/AutoMovieVector3Tuple";
import type { AutoMovieBernsteinGrid64 } from "./AutoMovieBernsteinGrid64";

/** Data and callback contracts shared by the LocalHermiteField64 operations. */
export namespace IAutoMovieLocalHermiteField64 {
  /**
   * Exact analytic cell; rows run along station t, columns along normalized
   * phase u.
   */
  export interface ICell {
    /** First normalized path phase. */
    u0: number;
    /** Last normalized path phase, strictly greater than u0. */
    u1: number;
    /** Millimetre bicubic coefficient rows, station first and path second. */
    grid: AutoMovieBernsteinGrid64;
  }

  /**
   * Millimetre position and full partials per normalized phase and physical
   * station mm.
   */
  export interface IJet {
    /** Source curve position in millimetres. */
    position: AutoMovieVector3Tuple;
    /** Derivative per normalized path phase, millimetres. */
    pathPartial: AutoMovieVector3Tuple;
    /** Derivative per physical station millimetre. */
    stationPartial: AutoMovieVector3Tuple;
  }

  /**
   * Readers over an admitted field.
   *
   * The field keeps its own copies of the station spacing, path phases and
   * spans, so later changes to the inputs do not affect a read. Every read
   * returns values that the caller owns.
   */
  export interface IPrepared {
    /**
     * Increasing local phase cells for one admitted physical station interval.
     *
     * An index that is not a whole interval number of the field throws. So does
     * a station derivative or cell control outside binary64.
     */
    interval: (index: number) => IAutoMovieLocalHermiteField64.ICell[];
    /**
     * Authoritative saved-path value and right-sided partials; u=1 uses the
     * left span.
     *
     * An index that is not a whole station number of the field, or a phase
     * outside [0, 1], throws. So does a partial outside binary64.
     */
    station: (index: number, u: number) => IAutoMovieLocalHermiteField64.IJet;
  }
}
