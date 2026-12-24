import type { IAutoMovieGeometryError } from "@automovie/interface";

import type { IAutoMovieSolidCycle } from "./IAutoMovieSolidCycle";
import type { IAutoMovieSolidMesh } from "./IAutoMovieSolidMesh";

/**
 * A planned triangle whose interior probe the keep predicate refused, so the
 * plan would cover a part of the chart outside the kept source partition.
 */
export interface IAutoMovieSolidMeshPlanPartitionError extends IAutoMovieGeometryError {
  /** Discriminant: a triangle left the kept source partition. */
  readonly type: "partition";

  /** The native-chart point the keep predicate refused. */
  readonly probe: IAutoMovieSolidCycle.IChartPoint;

  /** Source membership read at this probe by a face's published grid. */
  readonly membership?: IAutoMovieSolidMesh.IMembership;
}
