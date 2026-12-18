/** An anchor that a content names. */
export interface IEnvironmentAnchorReference {
  /** The anchor, such as `house/ground/kitchen`. */
  readonly anchor: string;

  /** Where the content names it, such as `room.room`. */
  readonly path: string;
}
