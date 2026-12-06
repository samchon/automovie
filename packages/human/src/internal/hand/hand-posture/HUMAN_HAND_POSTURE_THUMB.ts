import type { IAutoMovieHumanHandThumbPosture } from "@automovie/interface";

/**
 * The thumb's phalanges as `[spread, flexion]` in degrees in the hand's
 * frame on its knuckles. CONVENTION from the shared hand form's own thumb,
 * kept for the consumers that read the bind's thumb in the hand's frame;
 * the thumb's bones are posed by {@link thumbRest} on its own metacarpal.
 */
export const HUMAN_HAND_POSTURE_THUMB: IAutoMovieHumanHandThumbPosture = {
  proximal: [2.8, 35.6],
  distal: [1.8, 23.8],
};
