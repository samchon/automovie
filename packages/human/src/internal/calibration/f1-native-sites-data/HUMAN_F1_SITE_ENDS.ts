import type { AutoMovieHumanF1NativeSites } from "../../../generation/f1/AutoMovieHumanF1NativeSites";
import { HUMAN_F1_PLACING_PATHS } from "../../native-body/f1-placing/HUMAN_F1_PLACING_PATHS";

/**
 * The names of each path's run ends: the trunk's two path centres around the three segment origins that divide it, and each limb's
 * path centres as `AutoMovieHumanF1Placing.PATHS` names them (the arm and the hand share one path).
 */
export const HUMAN_F1_SITE_ENDS: Record<AutoMovieHumanF1NativeSites.ISite["family"], readonly string[]> = {
  trunk: [
    HUMAN_F1_PLACING_PATHS["trunk"]![0]!,
    "pelvis",
    "thorax",
    "head",
    HUMAN_F1_PLACING_PATHS["trunk"]![1]!,
  ],
  arm: HUMAN_F1_PLACING_PATHS["arm"]!,
  hand: HUMAN_F1_PLACING_PATHS["hand"]!,
  leg: HUMAN_F1_PLACING_PATHS["leg"]!,
};
