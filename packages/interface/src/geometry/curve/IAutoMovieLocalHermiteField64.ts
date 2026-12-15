import type { AutoMovieBernsteinGrid64 } from "./AutoMovieBernsteinGrid64";
import type { AutoMovieVector3Tuple } from "../primitive/AutoMovieVector3Tuple";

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
   * Admitted field closures. Inputs must stay immutable until the caller
   * releases this object; only partitions and derivative weights are retained
   * in addition to inputs.
   */
  export interface IPrepared {
    /** Increasing local phase cells for one admitted physical station interval. */
    interval: (index: number) => IAutoMovieLocalHermiteField64.ICell[];
    /**
     * Authoritative saved-path value and right-sided partials; u=1 uses the
     * left span.
     */
    station: (index: number, u: number) => IAutoMovieLocalHermiteField64.IJet;
  }
}
