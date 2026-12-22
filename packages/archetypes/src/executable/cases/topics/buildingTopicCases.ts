import type { IArchetypeCase } from "../IArchetypeCase";
import { carCockpitCases } from "../carCockpitCases";
import { doorHardwareCases } from "../doorHardwareCases";
import { floorHazardPatchCases } from "../floorHazardPatchCases";
import { furnitureLiftCases } from "../furnitureLiftCases";
import { overheadBinCases } from "../overheadBinCases";
import { seatArticulationCases } from "../seatArticulationCases";
import { transitFittingsCases } from "../transitFittingsCases";
import { turnstileCases } from "../turnstileCases";
import { wheelchairTransferCases } from "../wheelchairTransferCases";

/** Fixtures of a building and its street. */
export const buildingTopicCases: Readonly<Record<string, IArchetypeCase>> = {
  ...carCockpitCases,
  ...doorHardwareCases,
  ...floorHazardPatchCases,
  ...furnitureLiftCases,
  ...overheadBinCases,
  ...seatArticulationCases,
  ...transitFittingsCases,
  ...turnstileCases,
  ...wheelchairTransferCases,
};
