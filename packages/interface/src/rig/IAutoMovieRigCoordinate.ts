/** A coordinate named inside its own rig. */
export interface IAutoMovieRigCoordinate {
  /** Joint, share or channel. */
  readonly of: string;

  /** Axis of a joint with several, or `x`, `y` or `twist` of a ball. */
  readonly axis?: string;
}
