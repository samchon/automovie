import type { IAutoMoviePoseKeypointActor } from "./IAutoMoviePoseKeypointActor";

/** One play of a shot in one output frame, with the bodies that it shows. */
export interface IAutoMoviePoseKeypointPlay {
  /** Id of the entry or of the clip in the edit. It tells two plays of one shot apart. */
  entry: string;

  /** The shot id without its `shot:` prefix, or the shot id itself when it has none. */
  beat: string;

  /**
   * Linear weight of the play in the finished picture, as `IAutoMovieFilmStack.IShare.weight`
   * states it. In the middle of a dissolve both plays have 0.5.
   *
   * @minimum 0
   * @maximum 1
   */
  weight: number;

  /** The keypoints of every body that the play shows, possibly none. A body that rests has those of its pose. */
  actors: IAutoMoviePoseKeypointActor[];
}
