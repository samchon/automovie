import "../../../generation/AutoMovieHumanF1NativeSites";
import { HUMAN_F1_CALIBRATION_SITES } from "../AutoMovieHumanF1NativeCalibrationData";

import type { IFields } from "./IFields";

export const LEG: readonly [keyof IFields["leg"], number][] = [
  ["knee", HUMAN_F1_CALIBRATION_SITES.leg.knee.station],
  ["calf", HUMAN_F1_CALIBRATION_SITES.leg.calf.station],
  ["ankle", HUMAN_F1_CALIBRATION_SITES.leg.ankle.station],
];
