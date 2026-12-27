import type { AutoMovieVector3Tuple } from "../primitive/AutoMovieVector3Tuple";

/**
 * Public result records for mesh sections, in supplied frame coordinates in
 * millimetres. Supply valid mesh indexing and orthonormal section frames.
 */
export namespace IAutoMovieMeshExtract {
  /**
   * One directional support crossing of a section. Its point uses the input
   * millimetre frame and its reach is a signed projection from the station
   * centre.
   */
  export interface IExtreme {
    /**
     * The selected crossing in the input millimetre frame. Several directions
     * can reference the same returned tuple.
     */
    point: AutoMovieVector3Tuple;

    /**
     * Signed millimetres from the station centre along the specified unit
     * direction.
     */
    reach: number;
  }
}
