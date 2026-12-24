import type { IAutoMoviePopulationDesign } from "@automovie/interface";

import type { TellPopulation } from "./TellPopulation";

/**
 * The heroes of a population that can be kept, in their order.
 *
 * Each slot lies in `[0, count)` and appears once, and each actor appears once.
 * One that breaks this is told and left out before any slot is placed, so its
 * slot stays a member of the crowd.
 */
export function admitPopulationHeroes(
  population: Pick<IAutoMoviePopulationDesign, "id" | "count" | "heroes">,
  tell: TellPopulation,
): IAutoMoviePopulationDesign.IHero[] {
  const slots: Set<number> = new Set();
  const actors: Set<string> = new Set();
  const name: string = `Population "${population.id}"`;
  return (population.heroes ?? []).filter(({ slot, actor }, index): boolean => {
    const reason: string | null =
      slot < 0 || slot >= population.count
        ? `${name} slot ${slot} is outside 0..${population.count - 1}.`
        : slots.has(slot)
          ? `${name} promotes slot ${slot} more than once.`
          : null;
    if (reason !== null) {
      tell({
        kind: "range",
        path: `heroes[${index}].slot`,
        message: reason,
        value: slot,
      });
      return false;
    }
    if (actors.has(actor)) {
      tell({
        kind: "type",
        path: `heroes[${index}].actor`,
        message: `${name} names hero actor "${actor}" more than once.`,
        value: actor,
      });
      return false;
    }
    slots.add(slot);
    actors.add(actor);
    return true;
  });
}
