import type { IArchetypeCase } from "../IArchetypeCase";
import { packingToolsCases } from "../packingToolsCases";

/** Craft, garden and leisure goods. */
export const hobbyTopicCases: Readonly<Record<string, IArchetypeCase>> = {
  ...packingToolsCases,
};
