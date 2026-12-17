import type {
  IAutoMoviePrimitiveShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

/** Ordered local facts for the table's upright boxes and cylinders. */
export interface ITableMassLayout {
  /** Each solid's public part name. */
  readonly names: readonly string[];
  /** Publication uses these same local solids with fresh public ownership. */
  readonly shapes: readonly IAutoMoviePrimitiveShape[];
  readonly options: readonly (AutoMovieArchetypeBuilder.IOptions | undefined)[];
  /** Relative solid weights before applying the total mass. */
  readonly weights: readonly number[];
  /** Centres in model metres, including every zero-weight solid. */
  readonly centres: readonly IAutoMovieVector3[];
  /** Central moments per unit mass for the admitted local primitives. */
  readonly units: readonly IAutoMovieVector3[];
}
