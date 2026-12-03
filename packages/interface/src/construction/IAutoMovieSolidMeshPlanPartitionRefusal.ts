import type { AutoMovieVector2Tuple } from "../geometry/AutoMovieVector2Tuple";

/**
 * A planned triangle whose interior probe the keep predicate refused, so the
 * plan would cover a part of the chart outside the kept source partition.
 */
export interface IAutoMovieSolidMeshPlanPartitionRefusal {
  /** No plan was made. */
  success: false;

  /** Discriminant: a triangle left the kept source partition. */
  type: "partition";

  /** The refused triangle, its cover and probe, as text. */
  reason: string;

  /** The native-chart point the keep predicate refused. */
  probe: AutoMovieVector2Tuple;
}
