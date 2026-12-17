import type { IAutoMovieEnvironmentRoomReference } from "./IAutoMovieEnvironmentRoomReference";
import type { IAutoMovieEnvironmentStairRun } from "./IAutoMovieEnvironmentStairRun";
import type { IAutoMovieEnvironmentSteps } from "./IAutoMovieEnvironmentSteps";

/** One straight flight inside a building, between two neighbouring storeys. */
export interface IAutoMovieEnvironmentStair {
  /** Id, unique among the building's storeys and stairs. */
  id: string;

  /** The room at its foot. */
  from: IAutoMovieEnvironmentRoomReference;

  /** The room at its head, one storey higher. */
  to: IAutoMovieEnvironmentRoomReference;

  /** Its centre line on the plan. */
  run: IAutoMovieEnvironmentStairRun;

  /**
   * Clear width across the run, metres.
   *
   * @exclusiveMinimum 0
   */
  width: number;

  /** Its steps. */
  steps: IAutoMovieEnvironmentSteps;

  /**
   * Least clear height above every step, metres. Absent, none is asked and the
   * slab is cut over the whole run.
   *
   * @exclusiveMinimum 0
   */
  headroom?: number;
}
