import type { IArchetypeCase } from "../IArchetypeCase";
import { clayWorkpieceCases } from "../clayWorkpieceCases";
import { gardenToolCases } from "../gardenToolCases";
import { instrumentAccessoryCases } from "../instrumentAccessoryCases";
import { markAndDoseCases } from "../markAndDoseCases";
import { packingToolsCases } from "../packingToolsCases";
import { ritualPropsCases } from "../ritualPropsCases";
import { sculptingStandCases } from "../sculptingStandCases";
import { tabletopSocialPropsCases } from "../tabletopSocialPropsCases";
import { woodStockCases } from "../woodStockCases";
import { woodworkingToolCases } from "../woodworkingToolCases";

/** Craft, garden, music and leisure goods. */
export const hobbyTopicCases: readonly Readonly<Record<string, IArchetypeCase>>[] = [
  packingToolsCases,
  woodworkingToolCases,
  woodStockCases,
  gardenToolCases,
  clayWorkpieceCases,
  sculptingStandCases,
  ritualPropsCases,
  tabletopSocialPropsCases,
  instrumentAccessoryCases,
  markAndDoseCases,
];
