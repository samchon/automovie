
import "../../native-body/f1/AutoMovieHumanF1NativeSites";
import type {
  IAutoMovieHumanF1NativeLaw,
} from "../../native-body/f1-contracts/IAutoMovieHumanF1NativeLaw";
import { HUMAN_F1_CALIBRATION_SITES } from "../f1-native-calibration-data/HUMAN_F1_CALIBRATION_SITES";

/**
 * The arm's caliper sites on its path, mm, from the site owner: mid upper
 * arm, elbow, maximum forearm girth and wrist over stylion.
 */
export const HUMAN_F1_NATIVE_CALIBRATION_ARM: readonly [keyof IAutoMovieHumanF1NativeLaw.IFields["arm"], number][] = [
  ["upperArm", HUMAN_F1_CALIBRATION_SITES.arm.upperArm.station],
  ["elbow", HUMAN_F1_CALIBRATION_SITES.arm.elbow.station],
  ["forearm", HUMAN_F1_CALIBRATION_SITES.arm.forearm.station],
  ["wrist", HUMAN_F1_CALIBRATION_SITES.arm.wrist.station],
];
