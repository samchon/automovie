/** A cruising speed held until the frame brakes at the path's end. */
export interface IAutoMovieMotionHumanFormationCruiseSpeed {
  /** Discriminator: a cruising speed. */
  type: "cruise";

  /** The cruising speed, metres per second. */
  speed: number;

  /** Absent from a cruising speed. */
  marks?: never;
}
