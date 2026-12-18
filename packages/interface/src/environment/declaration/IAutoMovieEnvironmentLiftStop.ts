import type { IAutoMovieEnvironmentHeight } from "./IAutoMovieEnvironmentHeight";

/** One floor at which a lift stops. */
export interface IAutoMovieEnvironmentLiftStop {
  /** Id, unique in the lift. `cab` is taken. */
  id: string;

  /**
   * Its floor. An anchor lies on the lift's middle line, at the car's sill, the
   * landing's edge or the middle of the front wall, upright and facing like the
   * lift. A building's doorway in the front wall may also face into the shaft.
   * The distance of any other anchor is refused with the measured error.
   */
  at: IAutoMovieEnvironmentHeight;
}
