import type {
  IAutoMovieCompiledInstancePrototype,
  IAutoMovieSelectInstancePrototype,
} from "@automovie/interface";

import type { TellPopulation } from "./TellPopulation";
import { prepareInstanceDraw } from "./prepareInstanceDraw";

/**
 * Prepare a population's choice of model per place: the one a slot names, or a draw by
 * the declared weights.
 *
 * A name that the table lacks is told and the slot draws. A slot that draws tells
 * weights that name no share: a negative or infinite one, which is never drawn,
 * or a table that sums to zero, which gives its first choice. A population whose slots
 * all name their model needs no weights. An empty table has nothing to give.
 */
export function prepareSelectInstancePrototype<
  Choice extends Pick<IAutoMovieCompiledInstancePrototype, "id" | "model" | "weight">,
>(
  population: IAutoMovieSelectInstancePrototype.IPopulation<Choice>,
  tell?: TellPopulation,
): (slot: number, explicit: string | undefined) => Choice {
  // Retain the declared order and the original entries together. An explicit
  // choice still needs no weight reads, even when every member names a model.
  const { id, seed } = population;
  const prototypes: readonly Choice[] = population.prototypes.slice();
  let named: Map<string, Choice> | undefined;
  let draw: ((slot: number, missing?: string) => Choice) | undefined;
  return (slot, explicit): Choice => {
    if (explicit !== undefined) {
      if (named === undefined) {
        named = new Map();
        for (const choice of prototypes)
          if (!named.has(choice.id)) named.set(choice.id, choice);
      }
      const match: Choice | undefined = named.get(explicit);
      if (match !== undefined) return match;
    }
    draw ??= prepareInstanceDraw({ id, seed, prototypes }, tell);
    return draw(slot, explicit);
  };
}
