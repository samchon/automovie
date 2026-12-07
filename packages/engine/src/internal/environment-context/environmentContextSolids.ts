import {
  IAutoMovieContextOccluder,
  IAutoMovieEnvironmentContext,
  type IAutoMovieAnalysisSolid,
} from "@automovie/interface";

export function environmentContextSolids(
  context: IAutoMovieEnvironmentContext,
): IAutoMovieAnalysisSolid[] {
  return context.occluders.map(
    (occluder: IAutoMovieContextOccluder): IAutoMovieAnalysisSolid => ({
      id: occluder.id,
      planes: occluder.planes,
    }),
  );
}
