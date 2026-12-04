import "../../../generation/AutoMovieHumanF1NativeSites";
import { HUMAN_F1_CALIBRATION_SITES } from "../AutoMovieHumanF1NativeCalibrationData";

export const EXTREMITIES: Record<"hand" | "foot", number> = {
  hand: HUMAN_F1_CALIBRATION_SITES.extremities.hand.station,
  foot: HUMAN_F1_CALIBRATION_SITES.extremities.foot.station,
};
