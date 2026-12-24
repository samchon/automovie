import type { IAutoMovieRigCoordinate } from "./IAutoMovieRigCoordinate";
import type { IAutoMovieRigRange } from "./IAutoMovieRigRange";

/**
 * A coordinate that lies in a range, its bounds included.
 *
 * @template Coordinate How a coordinate is named.
 */
export interface IAutoMovieRigCondition<Coordinate = IAutoMovieRigCoordinate> {
  /** The coordinate. */
  readonly coordinate: Coordinate;

  /** The range in which the condition is met. */
  readonly range: IAutoMovieRigRange;
}
