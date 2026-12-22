import type { IArchetypeCase } from "../IArchetypeCase";
import { clickPenCases } from "../clickPenCases";
import { stylusCases } from "../stylusCases";

/** Handheld devices, instruments and machines with controls. */
export const devicesTopicCases: Readonly<Record<string, IArchetypeCase>> = {
  ...clickPenCases,
  ...stylusCases,
};
