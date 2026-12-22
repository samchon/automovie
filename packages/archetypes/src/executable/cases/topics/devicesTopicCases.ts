import type { IArchetypeCase } from "../IArchetypeCase";
import { clickPenCases } from "../clickPenCases";
import { computerMouseCases } from "../computerMouseCases";
import { deskMonitorCases } from "../deskMonitorCases";
import { gamepadCases } from "../gamepadCases";
import { laptopCases } from "../laptopCases";
import { microphoneCases } from "../microphoneCases";
import { phoneCases } from "../phoneCases";
import { stylusCases } from "../stylusCases";

/** Handheld devices, instruments and machines with controls. */
export const devicesTopicCases: Readonly<Record<string, IArchetypeCase>> = {
  ...clickPenCases,
  ...computerMouseCases,
  ...deskMonitorCases,
  ...gamepadCases,
  ...laptopCases,
  ...microphoneCases,
  ...phoneCases,
  ...stylusCases,
};
