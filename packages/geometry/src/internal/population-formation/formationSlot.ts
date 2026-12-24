import type {
  IAutoMovieFormationDesign,
  IAutoMovieFormationGrounding,
  IAutoMovieFormationSlot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { formationSlotPosition } from "./formationSlotPosition";
import { formationSlotRecord } from "./formationSlotRecord";
import { prepareFormationSlotRotation } from "./prepareFormationSlotRotation";

export function formationSlot(
  formation: IAutoMovieFormationDesign & IAutoMovieFormationGrounding,
  slot: number,
): IAutoMovieFormationSlot {
  const position: IAutoMovieVector3 = formationSlotPosition(formation, slot);
  return formationSlotRecord(formation, slot, {
    actor:
      formation.heroOverrides.find(
        (hero: IAutoMovieFormationDesign["heroOverrides"][number]): boolean =>
          hero.slot === slot,
      )?.actor ?? null,
    position,
    rotation: prepareFormationSlotRotation(formation)(position),
  });
}
