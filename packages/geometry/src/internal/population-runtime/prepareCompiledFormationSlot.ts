import type {
  IAutoMovieCompiledFormation,
  IAutoMovieFormationSlot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryPopulationFormation } from "../../populationRuntime/AutoMovieGeometryPopulationFormation";

const formationSlotRecord = AutoMovieGeometryPopulationFormation.formationSlotRecord;
const prepareFormationSlotPosition = AutoMovieGeometryPopulationFormation.prepareFormationSlotPosition;

export function prepareCompiledFormationSlot(
  formation: IAutoMovieCompiledFormation,
  position: (slot: number) => IAutoMovieVector3 =
    prepareFormationSlotPosition(formation),
): (slot: number) => IAutoMovieFormationSlot {
  const heroes = new Map<number, string>();
  // Hero slots are unique zero-based integers below the count, as the design
  // contract states and the compiler copies them.
  for (const hero of formation.heroes) heroes.set(hero.slot, hero.actor);
  return (slot) => formationSlotRecord(formation, slot, {
    actor: heroes.get(slot) ?? null,
    position: position(slot),
  });
}
