import type { IArchetypeCase } from "../IArchetypeCase";
import { carCockpitCases } from "../carCockpitCases";
import { doorHardwareCases } from "../doorHardwareCases";
import { floorHazardPatchCases } from "../floorHazardPatchCases";
import { furnitureLiftCases } from "../furnitureLiftCases";
import { overheadBinCases } from "../overheadBinCases";
import { seatArticulationCases } from "../seatArticulationCases";
import { seatbeltTongueCases } from "../seatbeltTongueCases";
import { transitFittingsCases } from "../transitFittingsCases";
import { turnstileCases } from "../turnstileCases";
import { wheelchairTransferCases } from "../wheelchairTransferCases";

/** Fixtures of a building and its street. */
export const buildingTopicCases: readonly Readonly<Record<string, IArchetypeCase>>[] = [
  carCockpitCases,
  doorHardwareCases,
  floorHazardPatchCases,
  furnitureLiftCases,
  overheadBinCases,
  seatArticulationCases,
  seatbeltTongueCases,
  transitFittingsCases,
  turnstileCases,
  wheelchairTransferCases,
];
