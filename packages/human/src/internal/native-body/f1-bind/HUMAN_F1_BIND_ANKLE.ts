import type { AutoMovieHumanF1Bind } from "../../../generation/f1/AutoMovieHumanF1Bind";

/** The leg's own skin below the trunk: the leg, the toes and their blends. */
const FOOT: RegExp =
  /^(leg|toe\.\w+|root\.toe\.\w+)(\.mirror)?$/;

/**
 * The ankle: the foot's chain against the shank, over the leg's own skin. Fit
 * to MPFB2 within 0.143 over 222 vertices.
 */
export const HUMAN_F1_BIND_ANKLE: AutoMovieHumanF1Bind.IJoint = {
  name: "foot",
  chain: ["foot", "footBall", "footEnd"],
  rivals: [["thigh", "calf", "foot"]],
  owners: FOOT,
  contest: { at: -1.16, half: 1.91 },
  along: { at: -1.42, half: 0.72 },
};
