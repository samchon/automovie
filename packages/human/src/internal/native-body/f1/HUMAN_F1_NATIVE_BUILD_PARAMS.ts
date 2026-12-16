import { HUMAN_F1_ARM_END_MM } from "../../arm/f1-arm-end/HUMAN_F1_ARM_END_MM";
import { HUMAN_F1_CALIBRATION_SITES } from "../../calibration/f1-native-calibration-data/HUMAN_F1_CALIBRATION_SITES";
import { HUMAN_F1_NATIVE_CALIBRATION_ARM } from "../../calibration/f1-native-calibration/HUMAN_F1_NATIVE_CALIBRATION_ARM";
import { HUMAN_F1_NATIVE_CALIBRATION_EXTREMITIES } from "../../calibration/f1-native-calibration/HUMAN_F1_NATIVE_CALIBRATION_EXTREMITIES";
import { HUMAN_F1_NATIVE_CALIBRATION_LEG } from "../../calibration/f1-native-calibration/HUMAN_F1_NATIVE_CALIBRATION_LEG";
import { HUMAN_F1_NATIVE_CALIBRATION_RAIL } from "../../calibration/f1-native-calibration/HUMAN_F1_NATIVE_CALIBRATION_RAIL";
import { HUMAN_F1_NATIVE_CALIBRATION_WALL } from "../../calibration/f1-native-calibration/HUMAN_F1_NATIVE_CALIBRATION_WALL";
import { HUMAN_F1_SEGMENT_LENGTHS_F1 } from "../../calibration/f1-segment-lengths/HUMAN_F1_SEGMENT_LENGTHS_F1";
import { HUMAN_F1_ROOT_RAILS_ARM } from "../../shape-curves/f1-root-rails/HUMAN_F1_ROOT_RAILS_ARM";
import { HUMAN_F1_ROOT_RAILS_NOSE } from "../../shape-curves/f1-root-rails/HUMAN_F1_ROOT_RAILS_NOSE";
import type { IHumanNativeBuildParams } from "../native-scaling/IHumanNativeBuildParams";
import { HUMAN_F1_PLACING_TABLE } from "./HUMAN_F1_PLACING_TABLE";
import { HUMAN_F1_TRUNK_LENGTH_PARAMS } from "./HUMAN_F1_TRUNK_LENGTH_PARAMS";

/** F1's original material stations, rails and skeletal references. */
export const HUMAN_F1_NATIVE_BUILD_PARAMS: IHumanNativeBuildParams = {
  wall: HUMAN_F1_NATIVE_CALIBRATION_WALL,
  arm: HUMAN_F1_NATIVE_CALIBRATION_ARM,
  leg: HUMAN_F1_NATIVE_CALIBRATION_LEG,
  armEndMm: HUMAN_F1_ARM_END_MM,
  extremities: HUMAN_F1_NATIVE_CALIBRATION_EXTREMITIES,
  digits: HUMAN_F1_CALIBRATION_SITES.digits,
  rail: HUMAN_F1_NATIVE_CALIBRATION_RAIL,
  armRails: HUMAN_F1_ROOT_RAILS_ARM,
  noseRails: HUMAN_F1_ROOT_RAILS_NOSE,
  placing: HUMAN_F1_PLACING_TABLE,
  lengths: HUMAN_F1_SEGMENT_LENGTHS_F1,
  trunk: HUMAN_F1_TRUNK_LENGTH_PARAMS,
};
