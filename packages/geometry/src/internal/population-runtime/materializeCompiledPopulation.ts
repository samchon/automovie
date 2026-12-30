import type {
  IAutoMovieCompiledPopulation,
  IAutoMovieMaterializeCompiledPopulation,
} from "@automovie/interface";

import type { TellPopulation } from "./TellPopulation";
import { preparePopulationCompiler } from "./preparePopulationCompiler";

/**
 * Compile one population as it can be placed. What its design asked beyond that
 * goes to `tell`; without it the first fault throws.
 */
export function materializeCompiledPopulation(
  props: IAutoMovieMaterializeCompiledPopulation.IProps,
  tell?: TellPopulation,
): IAutoMovieCompiledPopulation {
  return preparePopulationCompiler(props)(props.population, tell);
}
