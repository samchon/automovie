import { AutoMovieGeometryEnvironment } from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext,
  IAutoMoviePartSpace,
  IAutoMovieStagingBody,
} from "@automovie/interface";

/** Bind the Geometry reader to this space for all consumers of the staging request. */
export function prepareReplacementPaths(
  space: IAutoMovieCompilerQueryContext.IData<IAutoMoviePartSpace> | undefined,
): (placement: IAutoMovieStagingBody.IPlacement) => readonly string[] {
  return AutoMovieGeometryEnvironment.prepareReplacementPaths(space);
}
