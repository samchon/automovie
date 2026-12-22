import type { IArchetypeCase } from "../IArchetypeCase";
import { fryingPanCases } from "../fryingPanCases";
import { petBowlCases } from "../petBowlCases";

/** Kitchen, table and cleaning goods. */
export const householdTopicCases: Readonly<Record<string, IArchetypeCase>> = {
  ...fryingPanCases,
  ...petBowlCases,
};
