import type { IAutoMovieEnvironmentRoomReference } from "./IAutoMovieEnvironmentRoomReference";
import type { IAutoMovieEnvironmentStairRun } from "./IAutoMovieEnvironmentStairRun";
import type { IAutoMovieEnvironmentSteps } from "./IAutoMovieEnvironmentSteps";

/** One flight inside a building, between two neighbouring storeys. */
export interface IAutoMovieEnvironmentStair {
  /** Id, unique among the building's stairs. */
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
   * Height from the underside of each step to its top, metres. A flight whose steps
   * touch needs more than one riser. Absent, it is solid down to the lower floor,
   * so it cannot wind over itself.
   *
   * @exclusiveMinimum 0
   */
  thickness?: number;

  /**
   * Least clear height above every step, metres. Absent, none is asked and the
   * slab is cut over the whole run.
   *
   * @exclusiveMinimum 0
   */
  headroom?: number;
}
