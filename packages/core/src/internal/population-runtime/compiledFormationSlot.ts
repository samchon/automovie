import type {
  IAutoMovieCompiledFormation,
  IAutoMovieCompiledFormationHero,
  IAutoMovieFormationSlot,
} from "@automovie/interface";

import { formationSlotPosition } from "../population-formation/formationSlotPosition";
import { formationSlotRecord } from "../population-formation/formationSlotRecord";

export function compiledFormationSlot(
  formation: IAutoMovieCompiledFormation,
  slot: number,
): IAutoMovieFormationSlot {
  return formationSlotRecord(formation, slot, {
    actor:
      formation.heroes.find(
        (hero: IAutoMovieCompiledFormationHero): boolean => hero.slot === slot,
      )?.actor ?? null,
    position: formationSlotPosition(formation, slot),
  });
}
