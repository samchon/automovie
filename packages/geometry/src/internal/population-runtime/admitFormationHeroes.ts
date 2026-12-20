import { AutoMovieGeometryPopulationFormationOperations } from "../../operations/AutoMovieGeometryPopulationFormationOperations";
import type { IAutoMovieFormationDesign } from "@automovie/interface";

const assertFormationSlot = AutoMovieGeometryPopulationFormationOperations.assertFormationSlot;

/**
 * Admit a formation's hero overrides and return their slots.
 *
 * Each slot lies in `[0, count)` and appears once, and each actor id appears
 * once, as `IAutoMovieFormationDesign.IHeroOverride` declares. These are
 * domain conditions its types cannot express, so a violation is refused here,
 * before any slot is placed, instead of miscounting the anonymous slots.
 */
export function admitFormationHeroes(
  formation: IAutoMovieFormationDesign,
): ReadonlySet<number> {
  const slots: Set<number> = new Set();
  const actors: Set<string> = new Set();
  for (const hero of formation.heroOverrides) {
    assertFormationSlot(formation, hero.slot);
    if (slots.has(hero.slot))
      throw new RangeError(
        `Formation "${formation.id}" promotes slot ${hero.slot} more than once.`,
      );
    if (actors.has(hero.actor))
      throw new RangeError(
        `Formation "${formation.id}" names hero actor "${hero.actor}" more than once.`,
      );
    slots.add(hero.slot);
    actors.add(hero.actor);
  }
  return slots;
}
