import type { IArchetypeCase } from "../IArchetypeCase";
import { garmentStorageCases } from "../garmentStorageCases";

/** Furniture, bedding and room comfort. */
export const furnishingTopicCases: Readonly<Record<string, IArchetypeCase>> = {
  ...garmentStorageCases,
};
