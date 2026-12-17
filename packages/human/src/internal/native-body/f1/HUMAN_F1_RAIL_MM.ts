import type { IAutoMovieHumanF1 } from "../f1-contracts/IAutoMovieHumanF1";

/**
 * Where each limb's band lands on it, mm from the limb's first station: the
 * limb keeps its stations beyond. The arm's first station is 2 mm past the
 * armscye's plane and its path is nearly square to that plane for its first
 * 25 mm, so its ring 10 mm on lies beside the plane. The nose's band lands on
 * a curve (`NOSE_RAILS_MM`).
 */
export const HUMAN_F1_RAIL_MM: IAutoMovieHumanF1.IRailMm = {
  arm: 10,
  leg: 6,
  breast: 1,
};
