import {
  IAutoMovieEnvironmentContext,
  IAutoMovieEnvironmentInstant,
} from "@automovie/interface";

export function findEnvironmentInstant(
  context: IAutoMovieEnvironmentContext,
  id: string,
): IAutoMovieEnvironmentInstant | null {
  return (
    context.instants.find(
      (instant: IAutoMovieEnvironmentInstant): boolean => instant.id === id,
    ) ?? null
  );
}
