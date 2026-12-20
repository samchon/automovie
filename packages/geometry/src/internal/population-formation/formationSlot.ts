import type {
  IAutoMovieFormationDesign,
  IAutoMovieFormationGrounding,
  IAutoMovieFormationSlot,
} from "@automovie/interface";

import { formationSlotPosition } from "./formationSlotPosition";
import { formationSlotRecord } from "./formationSlotRecord";

export function formationSlot(
  formation: IAutoMovieFormationDesign & IAutoMovieFormationGrounding,
  slot: number,
): IAutoMovieFormationSlot {
  return formationSlotRecord(formation, slot, {
    actor:
      formation.heroOverrides.find(
        (hero: IAutoMovieFormationDesign["heroOverrides"][number]): boolean =>
          hero.slot === slot,
      )?.actor ?? null,
    position: formationSlotPosition(formation, slot),
  });
}
