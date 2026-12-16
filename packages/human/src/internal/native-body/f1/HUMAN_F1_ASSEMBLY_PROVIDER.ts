import { HUMAN_F1_ARM_END_MM } from "../../arm/f1-arm-end/HUMAN_F1_ARM_END_MM";
import { HUMAN_F1_CALIBRATION_SITES } from "../../calibration/f1-native-calibration-data/HUMAN_F1_CALIBRATION_SITES";
import type { IHumanAssemblyProvider } from "../placement/IHumanAssemblyProvider";
import { prepareHumanAssemblyProvider } from "../placement/prepareHumanAssemblyProvider";
import { HUMAN_F1_ASSEMBLY_SOURCE } from "./HUMAN_F1_ASSEMBLY_SOURCE";
import { HUMAN_F1_CONSTRUCTION_PARAMS } from "./HUMAN_F1_CONSTRUCTION_PARAMS";

export const HUMAN_F1_ASSEMBLY_PROVIDER: IHumanAssemblyProvider =
  prepareHumanAssemblyProvider(
    HUMAN_F1_ASSEMBLY_SOURCE,
    {
      armEndMm: HUMAN_F1_ARM_END_MM,
      kneeStationMm: HUMAN_F1_CALIBRATION_SITES.leg.knee.station,
    },
    HUMAN_F1_CONSTRUCTION_PARAMS,
  );
