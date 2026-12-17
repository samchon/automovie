import type { IAutoMovieEnvironmentHeight } from "./IAutoMovieEnvironmentHeight";

/** One floor at which a lift stops. */
export interface IAutoMovieEnvironmentLiftStop {
  /** Id, unique in the lift. `car` is taken. */
  id: string;

  /**
   * Its floor. An anchor must lie where the sill or the landing's edge comes to
   * lie, upright and facing like the lift; its distance from there is refused
   * with the measured error.
   */
  at: IAutoMovieEnvironmentHeight;
}
