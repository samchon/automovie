import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import type { IConstructionBoundary } from "./IConstructionBoundary";

/**
 * Read selected shared points in publication order supplied by the consumer.
 * The immutable publication owns both the boundary and its exact authorities.
 * The optional set certifies deterministic immutable surface generations.
 * Leave callbacks of unknown purity out of it. Replacing a frame, correction
 * or underlying coefficient requires a new surface identity.
 */
export type IConstructionBoundaryReader = (
  publication: IConstructionBoundary,
  indices: readonly number[],
  reusable?: ReadonlySet<IAutoMovieSolidSurface>,
) => IAutoMovieResult<AutoMovieVector3Tuple[], IAutoMovieGeometryError, null>;
