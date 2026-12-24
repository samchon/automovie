import type { IArchetypeCase } from "../IArchetypeCase";
import { accessHardwareCases } from "../accessHardwareCases";
import { cameraStandCases } from "../cameraStandCases";
import { celloCases } from "../celloCases";
import { clinicalMedicalCases } from "../clinicalMedicalCases";
import { djDeckCases } from "../djDeckCases";
import { drumKitCases } from "../drumKitCases";
import { windInstrumentCases } from "../windInstrumentCases";
import { coinCases } from "../coinCases";
import { keyRingCases } from "../keyRingCases";
import { walletCases } from "../walletCases";
import { clickPenCases } from "../clickPenCases";
import { computerMouseCases } from "../computerMouseCases";
import { deskBoomMicCases } from "../deskBoomMicCases";
import { deskMonitorCases } from "../deskMonitorCases";
import { selfieStickCases } from "../selfieStickCases";
import { gamepadCases } from "../gamepadCases";
import { laptopCases } from "../laptopCases";
import { microphoneCases } from "../microphoneCases";
import { ownDeviceCases } from "../ownDeviceCases";
import { paymentHardwareCases } from "../paymentHardwareCases";
import { phoneCases } from "../phoneCases";
import { presentationToolsCases } from "../presentationToolsCases";
import { productionGearCases } from "../productionGearCases";
import { rollatorCases } from "../rollatorCases";
import { stylusCases } from "../stylusCases";

/** Handheld devices, instruments and machines with controls. */
export const devicesTopicCases: readonly Readonly<Record<string, IArchetypeCase>>[] = [
  accessHardwareCases,
  cameraStandCases,
  celloCases,
  clinicalMedicalCases,
  djDeckCases,
  drumKitCases,
  windInstrumentCases,
  coinCases,
  clickPenCases,
  keyRingCases,
  walletCases,
  computerMouseCases,
  deskBoomMicCases,
  deskMonitorCases,
  selfieStickCases,
  gamepadCases,
  laptopCases,
  microphoneCases,
  ownDeviceCases,
  paymentHardwareCases,
  phoneCases,
  presentationToolsCases,
  productionGearCases,
  rollatorCases,
  stylusCases,
];
