import type {
  IAutoMovieBuiltElement,
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltPlacementBody,
  IAutoMovieBuiltPlacementBodyLocator,
  IAutoMovieBuiltPopulation,
  IAutoMovieSubjectBox,
} from "@automovie/interface";

import { environmentPartBoxes } from "../built-placement/environmentPartBoxes";
import { resolvePlacementBody } from "../built-placement/resolvePlacementBody";
import type { IResolveBodiesResult } from "./IResolveBodiesResult";
import type { IResolvedBody } from "./IResolvedBody";

/*
 * Every element and population of one building, resolved once.
 *
 * The building is staged once for every element's parts, and each body is then
 * resolved from that table. Resolving an element means tessellating its model
 * and walking its transform chain, so repeating it per body is the cost that
 * would make a whole-building sweep unusable.
 */
export function resolveBodies(
  environment: IAutoMovieBuiltEnvironment,
): IResolveBodiesResult {
  const parts: (IAutoMovieSubjectBox[] | undefined)[] =
    environmentPartBoxes(environment);
  const locators: IAutoMovieBuiltPlacementBodyLocator[] = [
    ...environment.elements.map(
      (
        element: IAutoMovieBuiltElement,
      ): IAutoMovieBuiltPlacementBodyLocator => ({
        kind: "element",
        id: element.id,
      }),
    ),
    ...(environment.populations ?? []).map(
      (
        population: IAutoMovieBuiltPopulation,
      ): IAutoMovieBuiltPlacementBodyLocator => ({
        kind: "population",
        id: population.set.id,
      }),
    ),
  ];
  const resolved: IResolvedBody[] = [];
  const unresolved: IAutoMovieBuiltPlacementBodyLocator[] = [];
  for (const locator of locators) {
    const body: IAutoMovieBuiltPlacementBody | null = resolvePlacementBody(
      {
        environment,
        target: locator,
        parts: (elementId: string): IAutoMovieSubjectBox[] | undefined =>
          parts[
            environment.elements.findIndex(
              (element: IAutoMovieBuiltElement): boolean =>
                element.id === elementId,
            )
          ],
      },
    );
    if (body === null) unresolved.push(locator);
    else resolved.push({ locator, body });
  }
  return { resolved, unresolved };
}
