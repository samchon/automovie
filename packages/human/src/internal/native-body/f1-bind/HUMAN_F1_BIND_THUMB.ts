import { HUMAN_F1_PLACING_PATHS } from "../f1-placing/HUMAN_F1_PLACING_PATHS";
import type { AutoMovieHumanF1Bind } from "../f1/AutoMovieHumanF1Bind";

/**
 * The thumb's carpometacarpal: the thumb against the palm, each finger and
 * the forearm, over the limb's own skin (the hand, its digits, their
 * blends and the wrist, never the thigh beside it), stepped along the
 * metacarpal past the joint. Fit to MPFB2 within
 * 0.099 over the 104 hand vertices it shares.
 */
export const HUMAN_F1_BIND_THUMB: AutoMovieHumanF1Bind.IJoint = {
  name: "thumb.metacarpal",
  chain: [...HUMAN_F1_PLACING_PATHS["finger.thumb"]!],
  rivals: [
    ["hand", "middle1"],
    ["lowerarm", "hand"],
    ...Object.entries(HUMAN_F1_PLACING_PATHS)
      .filter(([name]): boolean => name.startsWith("finger.") && name !== "finger.thumb")
      .map(([, path]): string[] => [...path]),
  ],
  owners:
    /^(hand|finger\.\w+|root\.finger\.\w+|wrist\.arm)(\.mirror)?$/,
  contest: { at: -0.94, half: 1.31 },
  along: { at: -1.68, half: 2.78 },
};
