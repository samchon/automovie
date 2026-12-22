import type { IArchetypeCase } from "../IArchetypeCase";
import { blanketCases } from "../blanketCases";
import { floorCushionCases } from "../floorCushionCases";
import { garmentStorageCases } from "../garmentStorageCases";
import { pillowCases } from "../pillowCases";
import { retailCheckoutCases } from "../retailCheckoutCases";
import { windowCoveringCases } from "../windowCoveringCases";

/** Furniture, bedding and room comfort. */
export const furnishingTopicCases: Readonly<Record<string, IArchetypeCase>> = {
  ...blanketCases,
  ...floorCushionCases,
  ...garmentStorageCases,
  ...pillowCases,
  ...retailCheckoutCases,
  ...windowCoveringCases,
};
