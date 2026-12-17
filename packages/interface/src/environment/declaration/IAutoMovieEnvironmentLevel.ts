import type { IAutoMovieEnvironmentOpening } from "./IAutoMovieEnvironmentOpening";
import type { IAutoMovieEnvironmentRoom } from "./IAutoMovieEnvironmentRoom";
import type { IAutoMovieEnvironmentWall } from "./IAutoMovieEnvironmentWall";

/** One storey. */
export interface IAutoMovieEnvironmentLevel {
  /** Id, unique among the building's storeys and stairs. */
  id: string;

  /**
   * Clear height from the floor to the ceiling, metres.
   *
   * @exclusiveMinimum 0
   */
  height: number;

  /**
   * Height of the finished floor above the building's origin, metres. Absent, the
   * lowest storey lies at 0 and every other two slabs above the ceiling below it,
   * which are that ceiling's slab and this floor's; a stated floor lies no lower
   * than that.
   */
  elevation?: number;

  /**
   * The rooms. Their interiors are disjoint, and rooms whose outlines run along
   * each other share the wall there.
   *
   * @minItems 1
   */
  rooms: readonly IAutoMovieEnvironmentRoom[];

  /** Walls that differ from the building's. */
  walls?: readonly IAutoMovieEnvironmentWall[];

  /** Doors, windows and passages. */
  openings?: readonly IAutoMovieEnvironmentOpening[];
}
