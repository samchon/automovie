import type { IAutoMovieCoordinateReference } from "../term/IAutoMovieCoordinateReference";

/**
 * How unwelcome the pose of a body is, as the `comfort` of its rig says.
 *
 * It is the sum over the coordinates that state one. It has no unit of its own and
 * compares poses of one body, and never two bodies. A rig that states no comfort
 * has no value.
 */
export interface IAutoMovieStagingMeasureComfort {
  /** The variant. */
  readonly type: "comfort";

  /** Id of the body. */
  readonly body: string;

  /** Coordinates that count. Absent, all. */
  readonly by?: readonly IAutoMovieCoordinateReference[];
}
