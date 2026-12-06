import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltPopulation,
} from "@automovie/interface";
import { requireBuiltSpace } from "../built-space-volume/requireBuiltSpace";
import { builtSpaceSubtree } from "../built-space-volume/builtSpaceSubtree";

export function environmentSpacePopulations(
  environment: IAutoMovieBuiltEnvironment,
  spaceId: string,
): IAutoMovieBuiltPopulation[] {
  requireBuiltSpace(environment, spaceId);
  const included: string[] = builtSpaceSubtree(environment.spaces, spaceId);
  return (environment.populations ?? []).filter(
    (population: IAutoMovieBuiltPopulation): boolean =>
      included.includes(population.space),
  );
}
