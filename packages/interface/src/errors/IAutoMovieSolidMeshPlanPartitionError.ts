import type { IAutoMovieGeometryError } from "./IAutoMovieGeometryError";

/**
 * A planned triangle whose interior probe the keep predicate refused, so the
 * plan would cover a part of the chart outside the kept source partition.
 */
export interface IAutoMovieSolidMeshPlanPartitionError extends IAutoMovieGeometryError {
  /** Discriminant: a triangle left the kept source partition. */
  readonly type: "partition";

  /** The native-chart point the keep predicate refused. */
  readonly probe: IAutoMovieSolidMeshPlanPartitionError.IProbe;
}

export namespace IAutoMovieSolidMeshPlanPartitionError {
  /** A point of the face's native chart, in the chart's own units. */
  export interface IProbe {
    /** The first chart coordinate. */
    readonly u: number;

    /** The second chart coordinate. */
    readonly v: number;
  }
}
