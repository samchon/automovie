import type {
  IAutoMovieBuiltElement,
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltPopulation,
} from "@automovie/interface";

import { builtSpaceSubtree } from "../built-space-volume/builtSpaceSubtree";
import { requireBuiltSpace } from "../built-space-volume/requireBuiltSpace";

export function environmentSpaceNodes(
  environment: IAutoMovieBuiltEnvironment,
  spaceId: string,
): string[] {
  requireBuiltSpace(environment, spaceId);
  const included: string[] = builtSpaceSubtree(environment.spaces, spaceId);
  return [
    ...environment.elements
      .filter(
        (element: IAutoMovieBuiltElement): boolean =>
          element.model !== null &&
          element.space !== null &&
          included.includes(element.space),
      )
      .map(
        (element: IAutoMovieBuiltElement): string =>
          `${environment.id}/${element.id}`,
      ),
    ...(environment.populations ?? [])
      .filter((population: IAutoMovieBuiltPopulation): boolean =>
        included.includes(population.space),
      )
      .map(
        (population: IAutoMovieBuiltPopulation): string =>
          `instance-set:${population.set.id}`,
      ),
  ];
}
