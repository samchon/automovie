import type { AutoMovieVector2Tuple } from "../geometry/AutoMovieVector2Tuple";
import type { IAutoMovieGeometryError } from "../validation/IAutoMovieGeometryError";

/**
 * A planned triangle whose interior probe the keep predicate refused, so the
 * plan would cover a part of the chart outside the kept source partition.
 */
export interface IAutoMovieSolidMeshPlanPartitionError extends IAutoMovieGeometryError {
  /** Discriminant: a triangle left the kept source partition. */
  readonly type: "partition";

  /** The native-chart point the keep predicate refused. */
  readonly probe: AutoMovieVector2Tuple;
}
