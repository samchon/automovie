import "../../../generation/AutoMovieHumanF1NativeSites";
import { HUMAN_F1_CALIBRATION_SITES } from "../AutoMovieHumanF1NativeCalibrationData";

import type { IFields } from "./IFields";

export const WALL: readonly [keyof IFields["wall"], number][] = [
  ["hipSkin", HUMAN_F1_CALIBRATION_SITES.wall.hip.station],
  [
    "omphalionWall",
    HUMAN_F1_CALIBRATION_SITES.wall.omphalion.station,
  ],
  [
    "underbustWall",
    HUMAN_F1_CALIBRATION_SITES.wall.underbust.station,
  ],
  ["bustWall", HUMAN_F1_CALIBRATION_SITES.wall.bust.station],
  ["neckSkin", HUMAN_F1_CALIBRATION_SITES.wall.neck.station],
  ["headSkin", HUMAN_F1_CALIBRATION_SITES.wall.head.station],
];
