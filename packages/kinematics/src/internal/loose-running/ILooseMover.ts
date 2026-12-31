import type { AutoMoviePhysicsLooseFollowing } from "@automovie/physics";

/** What moves a part, and since when. */
export interface ILooseMover {
  /** What moves it, or for `simulation` what does so from `from` on. */
  readonly by: AutoMoviePhysicsLooseFollowing.IChosen["by"];

  /**
   * Second from which only a simulation shows the part. Before it the part follows by its lag. `-Infinity` when it is
   * simulated through all of its life, and `Infinity` when it never is.
   */
  readonly from: number;
}
