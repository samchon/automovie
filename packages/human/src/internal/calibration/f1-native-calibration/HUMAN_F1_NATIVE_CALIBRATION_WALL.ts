
import "../../native-body/f1/AutoMovieHumanF1NativeSites";
import type {
  IAutoMovieHumanF1NativeLaw,
} from "../../native-body/f1-contracts/IAutoMovieHumanF1NativeLaw";
import { HUMAN_F1_CALIBRATION_SITES } from "../f1-native-calibration-data/HUMAN_F1_CALIBRATION_SITES";

/**
 * The trunk wall's caliper sites on the trunk path, mm, from the site owner
 * (`AutoMovieHumanF1NativeSites`): ISO 8559-1 5.3.13 hip level, ANSUR II
 * omphalion, ISO 8559-1 5.3.8 under bust and 5.3.4 bust point levels, and the
 * provisional neck (5.3.2, thyroid unreadable) and head sites. The field
 * names are the native inputs'
 * (`AutoMovieHumanF1NativeFieldTypes.IFields.wall`).
 */
export const HUMAN_F1_NATIVE_CALIBRATION_WALL: readonly [keyof IAutoMovieHumanF1NativeLaw.IFields["wall"], number][] = [
  ["hipSkin", HUMAN_F1_CALIBRATION_SITES.wall.hip.station],
  ["omphalionWall", HUMAN_F1_CALIBRATION_SITES.wall.omphalion.station],
  ["underbustWall", HUMAN_F1_CALIBRATION_SITES.wall.underbust.station],
  ["bustWall", HUMAN_F1_CALIBRATION_SITES.wall.bust.station],
  ["neckSkin", HUMAN_F1_CALIBRATION_SITES.wall.neck.station],
  ["headSkin", HUMAN_F1_CALIBRATION_SITES.wall.head.station],
];
