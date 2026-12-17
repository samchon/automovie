import type {
  IAutoMovieConstructionRealization,
  IAutoMovieGeometryError,
  IAutoMovieHumanParameters,
  IAutoMovieResult,
} from "@automovie/interface";

/** Neutral anatomy in metres, without posing or appearance. */
export type HumanSurfaceReader = (
  params: IAutoMovieHumanParameters,
) => IAutoMovieResult<IAutoMovieConstructionRealization.IMesh, IAutoMovieGeometryError, null>;
