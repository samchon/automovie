import { HUMAN_F1_PLACING_PATHS } from "../f1-placing/HUMAN_F1_PLACING_PATHS";
import type { AutoMovieHumanF1Bind } from "../f1/AutoMovieHumanF1Bind";
import { HUMAN_F1_BIND_ARM_CHAINS } from "./HUMAN_F1_BIND_ARM_CHAINS";
import { HUMAN_F1_BIND_LEG_CHAINS } from "./HUMAN_F1_BIND_LEG_CHAINS";

/**
 * The glenohumeral joint: the arm's chain against the trunk's axis and both
 * legs, over every owner but the head's. Fit to MPFB2 within 0.081 over 415
 * vertices.
 */
export const HUMAN_F1_BIND_SHOULDER: AutoMovieHumanF1Bind.IJoint = {
  name: "humerus",
  chain: [...HUMAN_F1_BIND_ARM_CHAINS[0]],
  rivals: [
    [...HUMAN_F1_PLACING_PATHS.trunk!],
    [...HUMAN_F1_BIND_LEG_CHAINS[0]],
    [...HUMAN_F1_BIND_LEG_CHAINS[1]],
  ],
  owners:
    /^(?!(head|nose|auricle|nostril|cut\.nostril|band\.(nose|auricle)))/,
  contest: { at: 0.77, half: 2.73 },
  along: { at: -2.1, half: 6.67 },
};
