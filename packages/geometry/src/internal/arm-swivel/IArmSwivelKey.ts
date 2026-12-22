import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * One pose of an arm that reaches its wrist, whose elbow may swivel.
 *
 * Every rotation and the axis share one frame. Swivel 0 is this pose, and a
 * positive swivel turns the upper arm and forearm right-handed about `axis`.
 * Arcs of several keys are comparable only when their poses agree on where 0
 * lies.
 */
export interface IArmSwivelKey {
  /** The rotation of the upper arm's parent. */
  readonly parent: IAutoMovieQuaternion;

  /** The upper arm's rotation. */
  readonly upper: IAutoMovieQuaternion;

  /** The forearm's rotation. */
  readonly lower: IAutoMovieQuaternion;

  /** The unit direction from the shoulder to the wrist. */
  readonly axis: IAutoMovieVector3;

  /**
   * The hand's required rotation, held while the elbow swivels. Null when only
   * the wrist's position is required, so the hand turns with the forearm.
   */
  readonly hand: IAutoMovieQuaternion | null;
}
