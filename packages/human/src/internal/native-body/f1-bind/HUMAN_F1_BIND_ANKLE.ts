import type { AutoMovieHumanF1Bind } from "../f1/AutoMovieHumanF1Bind";
import { HUMAN_F1_BIND_FOOT_CHAIN } from "./HUMAN_F1_BIND_FOOT_CHAIN";
import { HUMAN_F1_BIND_LEG_CHAINS } from "./HUMAN_F1_BIND_LEG_CHAINS";

/**
 * The ankle: the foot's chain against the shank, over the leg's own skin. Fit
 * to MPFB2 within 0.143 over 222 vertices.
 */
export const HUMAN_F1_BIND_ANKLE: AutoMovieHumanF1Bind.IJoint = {
  name: "foot",
  chain: [...HUMAN_F1_BIND_FOOT_CHAIN],
  rivals: [[...HUMAN_F1_BIND_LEG_CHAINS[0]]],
  owners: /^(leg|toe\.\w+|root\.toe\.\w+)(\.mirror)?$/,
  contest: { at: -1.16, half: 1.91 },
  along: { at: -1.42, half: 0.72 },
};
