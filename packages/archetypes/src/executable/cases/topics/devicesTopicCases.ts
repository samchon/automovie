import type { IArchetypeCase } from "../IArchetypeCase";
import { clickPenCases } from "../clickPenCases";
import { laptopCases } from "../laptopCases";
import { phoneCases } from "../phoneCases";
import { stylusCases } from "../stylusCases";

/** Handheld devices, instruments and machines with controls. */
export const devicesTopicCases: Readonly<Record<string, IArchetypeCase>> = {
  ...clickPenCases,
  ...laptopCases,
  ...phoneCases,
  ...stylusCases,
};
