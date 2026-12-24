import type { IAutoMovieFormationDesign } from "@automovie/interface";

import type { TellPopulation } from "./TellPopulation";



/**
 * The hero overrides of a formation that can be kept, in their order.
 *
 * Each slot lies in `[0, count)` and appears once, and each actor id appears
 * once, as `IAutoMovieFormationDesign.IHeroOverride` declares. These are
 * domain conditions its types cannot express. One that breaks them is told and
 * left out before any slot is placed, so its slot stays anonymous and counted.
 */
export function admitFormationHeroes(
  formation: IAutoMovieFormationDesign,
  tell: TellPopulation,
): IAutoMovieFormationDesign["heroOverrides"] {
  const slots: Set<number> = new Set();
  const actors: Set<string> = new Set();
  return formation.heroOverrides.filter(({ slot, actor }, index): boolean => {
    const name: string = `Formation "${formation.id}"`;
    const reason: string | null =
      slot < 0 || slot >= formation.count
        ? `${name} slot ${slot} is outside 0..${formation.count - 1}.`
        : slots.has(slot)
          ? `${name} promotes slot ${slot} more than once.`
          : null;
    if (reason !== null) {
      tell({ kind: "range", path: `heroOverrides[${index}].slot`, message: reason, value: slot });
      return false;
    }
    if (actors.has(actor)) {
      tell({
        kind: "type",
        path: `heroOverrides[${index}].actor`,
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
