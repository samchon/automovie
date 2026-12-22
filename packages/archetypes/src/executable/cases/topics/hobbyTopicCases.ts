import type { IArchetypeCase } from "../IArchetypeCase";
import { packingToolsCases } from "../packingToolsCases";
import { woodworkingToolCases } from "../woodworkingToolCases";

/** Craft, garden and leisure goods. */
export const hobbyTopicCases: Readonly<Record<string, IArchetypeCase>> = {
  ...packingToolsCases,
  ...woodworkingToolCases,
};
