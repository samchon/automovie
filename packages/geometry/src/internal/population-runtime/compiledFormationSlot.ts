import type {
  IAutoMovieCompiledFormation,
  IAutoMovieCompiledFormationHero,
  IAutoMovieFormationSlot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryPopulationFormation } from "../../populationRuntime/AutoMovieGeometryPopulationFormation";

const formationSlotPosition = AutoMovieGeometryPopulationFormation.formationSlotPosition;
const formationSlotRecord = AutoMovieGeometryPopulationFormation.formationSlotRecord;
const prepareFormationSlotRotation = AutoMovieGeometryPopulationFormation.prepareFormationSlotRotation;

export function compiledFormationSlot(
  formation: IAutoMovieCompiledFormation,
  slot: number,
): IAutoMovieFormationSlot {
  const position: IAutoMovieVector3 = formationSlotPosition(formation, slot);
  return formationSlotRecord(formation, slot, {
    actor:
      formation.heroes.find(
        (hero: IAutoMovieCompiledFormationHero): boolean => hero.slot === slot,
      )?.actor ?? null,
    position,
    rotation: prepareFormationSlotRotation(formation)(position),
  });
}
