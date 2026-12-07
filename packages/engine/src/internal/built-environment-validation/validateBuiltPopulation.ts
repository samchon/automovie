import type {
  IAutoMovieBuiltPopulation,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { validatePrototypeBounds } from "./validatePrototypeBounds";
import { validateSet } from "./validateSet";

export function validateBuiltPopulation(
  population: Pick<IAutoMovieBuiltPopulation, "set" | "prototypeBounds">,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  validatePrototypeBounds(
    population.prototypeBounds,
    `${path}.prototypeBounds`,
    collector,
  );
  validateSet(population.set, `${path}.set`, collector);
}
