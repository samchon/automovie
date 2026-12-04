import type { AutoMovieHumanF1NativeSites } from "../../../generation/AutoMovieHumanF1NativeSites";
import { AutoMovieHumanF1Placing } from "../../../generation/AutoMovieHumanF1Placing";

/*
 * The names of each path's run ends: the trunk's two path centres around the three segment origins that divide it, and each limb's
 * path centres as `AutoMovieHumanF1Placing.PATHS` names them (the arm and the hand share one path).
 */
export const HUMAN_F1_SITE_ENDS: Record<AutoMovieHumanF1NativeSites.ISite["family"], readonly string[]> = {
  trunk: [
    AutoMovieHumanF1Placing.PATHS["trunk"]![0]!,
    "pelvis",
    "thorax",
    "head",
    AutoMovieHumanF1Placing.PATHS["trunk"]![1]!,
  ],
  arm: AutoMovieHumanF1Placing.PATHS["arm"]!,
  hand: AutoMovieHumanF1Placing.PATHS["hand"]!,
  leg: AutoMovieHumanF1Placing.PATHS["leg"]!,
};
