import type { AutoMovieHumanF1RootRails } from "../../../generation/f1/AutoMovieHumanF1RootRails";
import { HUMAN_F1_ROOT_RAILS_ARM } from "./HUMAN_F1_ROOT_RAILS_ARM";
import { HUMAN_F1_ROOT_RAILS_NOSE } from "./HUMAN_F1_ROOT_RAILS_NOSE";

type ILanding = AutoMovieHumanF1RootRails.ILanding;

/**
 * Where each child's band lands on it, mm past the child's first knot: the single owner of the native root caliper sites
 * (`AutoMovieHumanF1NativeCalibration.RAIL`) and, once integrated, of `AutoMovieHumanF1.RAIL_MM`. The arm's is its periodic rail's
 * farthest landing and the nose's its nearest, read from the two rail tables above; the leg's 6 mm and the breast's 1 mm are the single
 * landing stations of the leg's split band and the mammary port, f1's authored values (`AutoMovieHumanF1.RAIL_MM`, which documents
 * them). Leaf data with no import, so the calibration and the figure share it without a module cycle.
 */
export const HUMAN_F1_ROOT_RAILS_LANDING: ILanding = {
  arm: Math.max(...HUMAN_F1_ROOT_RAILS_ARM),
  leg: 6,
  breast: 1,
  nose: Math.min(...HUMAN_F1_ROOT_RAILS_NOSE),
};
