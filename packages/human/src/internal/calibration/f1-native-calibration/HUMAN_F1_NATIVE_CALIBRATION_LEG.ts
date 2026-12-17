
import "../../native-body/f1/AutoMovieHumanF1NativeSites";
import type {
  IAutoMovieHumanF1NativeLaw,
} from "../../native-body/f1-contracts/IAutoMovieHumanF1NativeLaw";
import { HUMAN_F1_CALIBRATION_SITES } from "../f1-native-calibration-data/HUMAN_F1_CALIBRATION_SITES";

/**
 * The leg's caliper sites on its path, mm, from the site owner: knee joint
 * centre, widest calf and least ankle girth.
 */
export const HUMAN_F1_NATIVE_CALIBRATION_LEG: readonly [keyof IAutoMovieHumanF1NativeLaw.IFields["leg"], number][] = [
  ["knee", HUMAN_F1_CALIBRATION_SITES.leg.knee.station],
  ["calf", HUMAN_F1_CALIBRATION_SITES.leg.calf.station],
  ["ankle", HUMAN_F1_CALIBRATION_SITES.leg.ankle.station],
];
