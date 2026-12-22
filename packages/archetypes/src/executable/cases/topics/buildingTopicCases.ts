import type { IArchetypeCase } from "../IArchetypeCase";
import { doorHardwareCases } from "../doorHardwareCases";

/** Fixtures of a building and its street. */
export const buildingTopicCases: Readonly<Record<string, IArchetypeCase>> = {
  ...doorHardwareCases,
};
