import { HUMAN_F1_PLACING_PATHS } from "../f1-placing/HUMAN_F1_PLACING_PATHS";
import type { AutoMovieHumanF1Bind } from "../f1/AutoMovieHumanF1Bind";
import { HUMAN_F1_BIND_ARM_CHAINS } from "./HUMAN_F1_BIND_ARM_CHAINS";
import { HUMAN_F1_BIND_FOOT_CHAIN } from "./HUMAN_F1_BIND_FOOT_CHAIN";
import { HUMAN_F1_BIND_LEG_CHAINS } from "./HUMAN_F1_BIND_LEG_CHAINS";

/**
 * The hip: the leg's chain against the trunk's axis, the other leg and both
 * arms, over every owner but the head's. Fit to MPFB2 within 0.086 over 352
 * vertices. Bound before the shoulder, while the arms stand
 * clear of the thighs.
 */
export const HUMAN_F1_BIND_HIP: AutoMovieHumanF1Bind.IJoint = {
  name: "femur",
  chain: [...HUMAN_F1_BIND_LEG_CHAINS[0], HUMAN_F1_BIND_FOOT_CHAIN[1]!],
  rivals: [
    [...HUMAN_F1_PLACING_PATHS.trunk!],
    [...HUMAN_F1_BIND_LEG_CHAINS[1]],
    [...HUMAN_F1_BIND_ARM_CHAINS[0]],
    [...HUMAN_F1_BIND_ARM_CHAINS[1]],
  ],
  owners: /^(?!(head|nose|auricle|nostril|cut\.nostril|band\.(nose|auricle)))/,
  contest: { at: -0.38, half: 1.77 },
  along: { at: 0.15, half: 2.66 },
};
