import type { IAutoMovieCompilerLocation } from "../../compiler";

/** No repositioning. Subject-following paths without a bound get sampled verdicts. */
export interface IAutoMovieShotRefuse {
  readonly type: "refuse";
  readonly location?: IAutoMovieCompilerLocation;
  /**
   * Sphere radius in metres.
   *
   * @exclusiveMinimum 0
   */
  readonly radius: number;
}
