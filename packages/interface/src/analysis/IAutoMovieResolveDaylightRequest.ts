import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieEnvironmentInstant } from "./IAutoMovieEnvironmentInstant";

/** Data and callback contracts shared by the ResolveDaylightRequest operations. */
export namespace IAutoMovieResolveDaylightRequest {
  /**
   * Refuse a daylight request no honest study can be made from, and resolve its
   * instant and workplane frame.
   *
   * Authoring mistakes throw an `Error` naming the field; they never become
   * `unsupported` runs. The returned axes are normalized, and the normal is
   * their normalized right-handed cross product.
   */
  export interface IResult {
    /** Instant the study reads, or `null` for an artificial-light-only study. */
    instant: IAutoMovieEnvironmentInstant | null;

    /** Unit normal of the measured face. */
    normal: IAutoMovieVector3;

    /** Unit direction of the workplane's first axis. */
    axisU: IAutoMovieVector3;

    /** Unit direction of the workplane's second axis. */
    axisV: IAutoMovieVector3;
  }
}
