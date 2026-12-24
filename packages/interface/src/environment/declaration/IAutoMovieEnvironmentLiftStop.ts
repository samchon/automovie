import type { IAutoMovieEnvironmentHeight } from "./IAutoMovieEnvironmentHeight";

/**
 * One floor at which a lift stops.
 *
 * @todo Waits for the engine to drive the joints of any model by a schedule of
 *   targets. Then a jointed model with its schedule replaces this type.
 */
export interface IAutoMovieEnvironmentLiftStop {
  /** Id, unique in the lift. `cab` is taken. */
  id: string;

  /**
   * Its floor. An anchor lies on the lift's middle line, at the car's sill, the
   * landing's edge or the middle of the front wall, upright and facing like the
   * lift. A building's doorway in the front wall may also face into the shaft.
   * The lift stops at the height of any other anchor, and a finding gives its
   * distance from there.
   */
  at: IAutoMovieEnvironmentHeight;
}
