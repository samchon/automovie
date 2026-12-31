import type {
  IAutoMovieCompiledPopulation,
  IAutoMovieMaterializeCompiledPopulation,
} from "@automovie/interface";

import { AutoMovieGeometryText } from "../../text/AutoMovieGeometryText";
import type { TellPopulation } from "./TellPopulation";
import { preparePopulationCompiler } from "./preparePopulationCompiler";
import { tellWithin } from "./tellWithin";

/**
 * Compile each population of a list, keyed by id in code-unit order. With
 * `tell`, one that has nothing to place is left out and told, and the others are
 * compiled. Of two with one id the last is kept.
 */
export function populationInventory(
  props: IAutoMovieMaterializeCompiledPopulation.IInventoryProps,
  tell?: TellPopulation,
): Readonly<Record<string, IAutoMovieCompiledPopulation>> {
  const { populations } = props;
  if (populations.length === 0) return {};
  const compile = preparePopulationCompiler(props);
  const compiled: [string, IAutoMovieCompiledPopulation][] = [];
  const ids: Set<string> = new Set();
  const ordered = populations
    .map((population, index) => ({
      population,
      path: `populations[${index}]`,
    }))
    .sort((left, right): number =>
      AutoMovieGeometryText.compareCodeUnits(
        left.population.id,
        right.population.id,
      ),
    );
  for (const { population, path } of ordered) {
    const { id } = population;
    const say: TellPopulation | undefined = tellWithin(tell, path);
    if (ids.has(id))
      say?.({
        kind: "type",
        path: "id",
        message: `Population id "${id}" is stated more than once. The last is kept.`,
        value: id,
      });
    ids.add(id);
    try {
      compiled.push([
        id,
        compile(population, say),
      ]);
    } catch (error) {
      if (say === undefined) throw error;
      say({
        kind: "type",
        path: "",
        message: error instanceof Error ? error.message : String(error),
        value: id,
      });
    }
  }
  return Object.fromEntries(compiled);
}
