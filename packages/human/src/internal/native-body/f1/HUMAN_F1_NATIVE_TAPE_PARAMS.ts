import { HUMAN_F1_NATIVE_CALIBRATION_WALL } from "../../calibration/f1-native-calibration/HUMAN_F1_NATIVE_CALIBRATION_WALL";
import type { IHumanNativeTapeParams } from "../native-tape/IHumanNativeTapeParams";

function wallSite(
  field: (typeof HUMAN_F1_NATIVE_CALIBRATION_WALL)[number][0],
): number {
  const found = HUMAN_F1_NATIVE_CALIBRATION_WALL.find(
    ([name]): boolean => name === field,
  );
  if (found === undefined)
    throw new Error("native tape: the wall has no site " + field);
  return found[1];
}

/**
 * Pure F1 specimen parameter preset for bare-source anatomical tape reading
 * (`Own` single-specimen calibration sites derived from `AutoMovieHumanF1NativeSites`,
 * paired with numerical quadrature tolerances `ESTIMATE`).
 */
export const HUMAN_F1_NATIVE_TAPE_PARAMS: IHumanNativeTapeParams = {
  wallSites: {
    hip: wallSite("hipSkin"),
    omphalion: wallSite("omphalionWall"),
    underbust: wallSite("underbustWall"),
    neck: wallSite("neckSkin"),
  },
  materialTag: "f1.provisional.bare",
  longitudinalIntervals: 64,
  rootTolerance: 1e-7,
  maxRootIterations: 40,
};
