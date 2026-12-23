/**
 * A grounded high-seat mount or dismount on a stopped bicycle at a World
 * Triathlon boundary. The scene supplies this same bicycle before and after the
 * stopped transfer.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanBikeTransfer {
  /** Subject id of the bicycle. */
  on: string;

  /** Transfer from the floor to the saddle, or back to the floor. */
  mode: "mount" | "dismount";

  /**
   * Point on the mount or dismount line in world metres and trajectory heading in
   * degrees.
   */
  line: IAutoMovieMotionHumanBikeTransfer.ILine;
}

/** Named shapes of `IAutoMovieMotionHumanBikeTransfer`. */
export namespace IAutoMovieMotionHumanBikeTransfer {
  /** The `line` of `IAutoMovieMotionHumanBikeTransfer`. */
  export interface ILine {
    /** World X of a point on the line, in metres. */
    x: number;

    /** World Z of a point on the line, in metres. */
    z: number;

    /**
     * Trajectory heading in degrees about world +Y, zero along world +Z. A mount
     * sole must land past the line along it; a dismount sole short of it.
     */
    heading: number;
  }
}
