
import "../../native-body/f1/AutoMovieHumanF1NativeSites";
import type {
  IAutoMovieHumanF1NativeLaw,
} from "../../native-body/f1-contracts/IAutoMovieHumanF1NativeLaw";
import { HUMAN_F1_ROOT_RAILS_LANDING } from "../../shape-curves/f1-root-rails/HUMAN_F1_ROOT_RAILS_LANDING";

/**
 * Root caliper offsets past each child's first knot, mm: where its band
 * lands, from the rails' single owner.
 */
export const HUMAN_F1_NATIVE_CALIBRATION_RAIL: Record<keyof IAutoMovieHumanF1NativeLaw.IFields["roots"], number> = {
  arm: HUMAN_F1_ROOT_RAILS_LANDING.arm,
  leg: HUMAN_F1_ROOT_RAILS_LANDING.leg,
  breast: HUMAN_F1_ROOT_RAILS_LANDING.breast,
  nose: HUMAN_F1_ROOT_RAILS_LANDING.nose,
};
