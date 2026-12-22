import type { IArchetypeCase } from "../IArchetypeCase";
import { spectaclesHingeCases } from "../spectaclesHingeCases";

/** Garments and what a body wears or carries on it. */
export const wornTopicCases: Readonly<Record<string, IArchetypeCase>> = {
  ...spectaclesHingeCases,
};
