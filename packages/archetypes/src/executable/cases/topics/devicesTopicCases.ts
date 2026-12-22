import type { IArchetypeCase } from "../IArchetypeCase";
import { cameraStandCases } from "../cameraStandCases";
import { clickPenCases } from "../clickPenCases";
import { computerMouseCases } from "../computerMouseCases";
import { deskBoomMicCases } from "../deskBoomMicCases";
import { deskMonitorCases } from "../deskMonitorCases";
import { selfieStickCases } from "../selfieStickCases";
import { gamepadCases } from "../gamepadCases";
import { laptopCases } from "../laptopCases";
import { microphoneCases } from "../microphoneCases";
import { phoneCases } from "../phoneCases";
import { stylusCases } from "../stylusCases";

/** Handheld devices, instruments and machines with controls. */
export const devicesTopicCases: Readonly<Record<string, IArchetypeCase>> = {
  ...cameraStandCases,
  ...clickPenCases,
  ...computerMouseCases,
  ...deskBoomMicCases,
  ...deskMonitorCases,
  ...selfieStickCases,
  ...gamepadCases,
  ...laptopCases,
  ...microphoneCases,
  ...phoneCases,
  ...stylusCases,
};
