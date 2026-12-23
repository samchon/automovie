/**
 * A lift before any motion.
 *
 * @todo Waits for the engine to drive the joints of any model by a schedule of
 *   targets. Then a jointed model with its schedule replaces this type.
 */
export interface IAutoMovieEnvironmentLiftRest {
  /** Id of the stop at which the car stands. */
  stop: string;

  /**
   * The car's doors and that landing's. Open, each joint stands at the far end of
   * its travel. Every other landing is closed.
   */
  doors: "closed" | "open";
}
