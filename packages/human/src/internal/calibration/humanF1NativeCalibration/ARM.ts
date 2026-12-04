import "../../../generation/AutoMovieHumanF1NativeSites";
import { HUMAN_F1_CALIBRATION_SITES } from "../AutoMovieHumanF1NativeCalibrationData";

import type { IFields } from "./IFields";

export const ARM: readonly [keyof IFields["arm"], number][] = [
  [
    "upperArm",
    HUMAN_F1_CALIBRATION_SITES.arm.upperArm.station,
  ],
  ["elbow", HUMAN_F1_CALIBRATION_SITES.arm.elbow.station],
  [
    "forearm",
    HUMAN_F1_CALIBRATION_SITES.arm.forearm.station,
  ],
  ["wrist", HUMAN_F1_CALIBRATION_SITES.arm.wrist.station],
];
