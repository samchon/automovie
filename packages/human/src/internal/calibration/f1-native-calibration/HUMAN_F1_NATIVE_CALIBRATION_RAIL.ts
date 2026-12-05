import type { IAutoMovieHumanF1NativeLaw } from "@automovie/interface";
import "../../../generation/AutoMovieHumanF1NativeSites";
import { humanF1RootRailsLanding } from "../../shape-curves/f1-root-rails/humanF1RootRailsLanding";


/**
 * Root caliper offsets past each child's first knot, mm: where its band
 * lands, from the rails' single owner.
 */
export const HUMAN_F1_NATIVE_CALIBRATION_RAIL: Record<keyof IAutoMovieHumanF1NativeLaw.IFields["roots"], number> = {
  arm: humanF1RootRailsLanding.arm,
  leg: humanF1RootRailsLanding.leg,
  breast: humanF1RootRailsLanding.breast,
  nose: humanF1RootRailsLanding.nose,
};
