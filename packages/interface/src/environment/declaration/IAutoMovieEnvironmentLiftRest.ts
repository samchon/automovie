/** A lift before any motion. */
export interface IAutoMovieEnvironmentLiftRest {
  /** Id of the stop at which the car stands. */
  stop: string;

  /**
   * The car's doors and that landing's. Open, each joint stands at the far end of
   * its travel. Every other landing is closed.
   */
  doors: "closed" | "open";
}
