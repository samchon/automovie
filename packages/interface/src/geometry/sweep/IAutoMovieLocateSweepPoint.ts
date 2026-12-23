import type { IAutoMovieVector3 } from "../primitive/IAutoMovieVector3";
import type { IAutoMovieSweepSurface } from "./IAutoMovieSweepSurface";

/** Input and output for radial section-plane inversion of a direction sweep. */
export namespace IAutoMovieLocateSweepPoint {
  /**
   * Finite model-space point and compiled direction-correspondence sweep
   * supplied for section-plane inversion.
   *
   * The solver reads the planes at steps no longer than `separation` along the
   * spine, halves every sign change down to adjacent numbers, and searches the
   * least distance to a plane between the samples for planes that lie closer
   * together or only touch the point.
   */
  export interface IProps {
    /**
     * Compiled sweep under direction correspondence, including the default when
     * omitted. Explicit parameter correspondence is refused.
     */
    surface: IAutoMovieSweepSurface;

    /**
     * Distance along the spine in metres. Two section planes through the point
     * at least this far apart are both found. The number of planes read is the
     * spine's length over this distance.
     *
     * @exclusiveMinimum 0
     */
    separation: number;

    /**
     * Finite position in the sweep's model frame in metres. Use coordinates for
     * which plane projections and radial evaluation remain representable.
     */
    point: IAutoMovieVector3;
  }

  /**
   * Selected normalized spine coordinate, polar turn and signed metre radial
   * residual.
   */
  export interface IResult {
    /**
     * Selected normalized chord coordinate in [0, 1]. It can be an end-plane
     * fallback when no plane holds the point.
     *
     * @minimum 0
     * @maximum 1
     */
    u: number;

    /**
     * Polar turn in [0, 1), measured from the first section axis toward the
     * second.
     *
     * @minimum 0
     * @exclusiveMaximum 1
     */
    v: number;

    /**
     * In-plane radial distance minus the compiled surface radius at the
     * selected address, in metres. Positive means outside the radial profile.
     *
     * The offset is measured in the selected slice plane. An end-plane fallback
     * can project a point lying outside the sweep's sampled span.
     */
    offset: number;
  }
}
