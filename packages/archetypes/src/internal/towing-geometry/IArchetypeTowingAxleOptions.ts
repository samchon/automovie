import type { IAutoMovieVector3 } from "@automovie/interface";

/** The axle field every support mode admits. */
export interface IArchetypeTowingAxleOptions {
  /**
   * The rear wheel centre in the trailer's model space, metres. When
   * `support` is also given, the two must agree. Defaults to the model's
   * origin.
   */
  axle?: IAutoMovieVector3;
}
