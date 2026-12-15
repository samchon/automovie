import type { AutoMovieHumanF1Bind } from "../../../generation/f1/AutoMovieHumanF1Bind";

/**
 * The thumb's carpometacarpal: the thumb against the palm, each finger and
 * the forearm, over the limb's own skin (the hand, its digits, their
 * blends and the wrist, never the thigh beside it), stepped along the
 * metacarpal past the joint. Fit to MPFB2 within
 * 0.099 over the 104 hand vertices it shares.
 */
export const HUMAN_F1_BIND_THUMB: AutoMovieHumanF1Bind.IJoint = {
  name: "thumb.metacarpal",
  chain: ["thumb1", "thumb2", "thumb3", "thumbEnd"],
  rivals: [
    ["hand", "middle1"],
    ["lowerarm", "hand"],
    ...["index", "middle", "ring", "pinky"].map((f: string): string[] => [
      f + "1",
      f + "2",
      f + "3",
      f + "End",
    ]),
  ],
  owners:
    /^(hand|finger\.\w+|root\.finger\.\w+|wrist\.arm)(\.mirror)?$/,
  contest: { at: -0.94, half: 1.31 },
  along: { at: -1.68, half: 2.78 },
};
