import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/** The `IResult`. */
export interface IAutoMovieComputeModelRestExtentResultValue {
  /**
   * New componentwise minimum of measured vertices in model metres. For
   * admitted geometry each component is at most max; the measurement does not
   * independently sanitize malformed coordinates.
   */
  min: IAutoMovieVector3;
  /**
   * New componentwise maximum in the same model frame. Both vectors belong to
   * the returned box and do not alias model vertices.
   */
  max: IAutoMovieVector3;
}
