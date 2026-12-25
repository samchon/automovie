/** A twist of a segment in numbers, ready to be read of placed links. */
export interface IRigTwist {
  /** Number of the coordinate that takes the value. */
  readonly follower: number;

  /** Number of the link that it moves. */
  readonly link: number;

  /** Value of the follower, degrees, for the frames of a pose. */
  readonly read: (frames: ArrayLike<number>) => number;
}
