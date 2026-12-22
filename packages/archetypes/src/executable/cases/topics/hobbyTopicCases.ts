import type { IArchetypeCase } from "../IArchetypeCase";
import { clayWorkpieceCases } from "../clayWorkpieceCases";
import { gardenToolCases } from "../gardenToolCases";
import { packingToolsCases } from "../packingToolsCases";
import { ritualPropsCases } from "../ritualPropsCases";
import { tabletopSocialPropsCases } from "../tabletopSocialPropsCases";
import { woodworkingToolCases } from "../woodworkingToolCases";

/** Craft, garden and leisure goods. */
export const hobbyTopicCases: Readonly<Record<string, IArchetypeCase>> = {
  ...packingToolsCases,
  ...woodworkingToolCases,
  ...gardenToolCases,
  ...clayWorkpieceCases,
  ...ritualPropsCases,
  ...tabletopSocialPropsCases,
};
