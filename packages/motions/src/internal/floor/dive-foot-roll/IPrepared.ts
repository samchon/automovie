import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDive,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * What `dive.plan` prepared for its `roll`.
 */
export interface IPrepared {
  /**
   * The `feet` `dive.plan` prepared.
   */
  feet: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDive.IParams>["entry"]["feet"];

  /**
   * The `body` `dive.plan` prepared.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The `up` `dive.plan` prepared.
   */
  up: IAutoMovieVector3;
}
