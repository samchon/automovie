import type { IArchetypeCase } from "../IArchetypeCase";
import { doorHardwareCases } from "../doorHardwareCases";
import { seatArticulationCases } from "../seatArticulationCases";

/** Fixtures of a building and its street. */
export const buildingTopicCases: Readonly<Record<string, IArchetypeCase>> = {
  ...doorHardwareCases,
  ...seatArticulationCases,
};
