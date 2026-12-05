import type { AutoMovieHumanF1RootRails } from "../../../generation/AutoMovieHumanF1RootRails";
import { humanF1RootRailsArm } from "./humanF1RootRailsArm";
import { humanF1RootRailsNose } from "./humanF1RootRailsNose";


type ILanding = AutoMovieHumanF1RootRails.ILanding;

/**
 * Where each child's band lands on it, mm past the child's first knot: the single owner of the native root caliper sites
 * (`AutoMovieHumanF1NativeCalibration.RAIL`) and, once integrated, of `AutoMovieHumanF1.RAIL_MM`. The arm's is its periodic rail's
 * farthest landing and the nose's its nearest, read from the two rail tables above; the leg's 6 mm and the breast's 1 mm are the single
 * landing stations of the leg's split band and the mammary port, f1's authored values (`AutoMovieHumanF1.RAIL_MM`, which documents
 * them). Leaf data with no import, so the calibration and the figure share it without a module cycle.
 */
export const humanF1RootRailsLanding: ILanding = {
  get arm(): number {
    return Math.max(...humanF1RootRailsArm);
  },
  leg: 6,
  breast: 1,
  get nose(): number {
    return Math.min(...humanF1RootRailsNose);
  },
};
