import "../../../generation/f1/AutoMovieHumanF1NativeSites";
import { HUMAN_F1_CALIBRATION_SITES } from "../f1-native-calibration-data/HUMAN_F1_CALIBRATION_SITES";

/**
 * The hand's and the foot's caliper sites, mm on the hand and leg paths,
 * from the site owner: the metacarpal heads' level (ISO 7250-1 6.3.3, ANSUR
 * hand circumference at metacarpale) and the ball of the foot (ANSUR II ball
 * of foot circumference).
 */
export const HUMAN_F1_NATIVE_CALIBRATION_EXTREMITIES: Record<"hand" | "foot", number> = {
  hand: HUMAN_F1_CALIBRATION_SITES.extremities.hand.station,
  foot: HUMAN_F1_CALIBRATION_SITES.extremities.foot.station,
};
