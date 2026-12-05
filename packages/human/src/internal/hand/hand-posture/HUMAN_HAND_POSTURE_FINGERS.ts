import type { IAutoMovieHumanHandFingerPosture } from "@automovie/interface";

/**
 * The fingers, index to little, in degrees. OBSERVED on the four reference
 * bodies along each finger's own sections, one shared value per joint, with
 * PIP and DIP placed by Buryanov and Kotiuk 2010's shares of the web-to-tip
 * length (`docs/anatomy/hand.md`, Capture posture). Holding one person out
 * moves a flexion or spread by at most 3.8 degrees and a DIP by up to 7.8.
 * The DIPs rest slightly extended (negative), so the active-flexion coupling
 * of DIP to two thirds of PIP does not describe this posture.
 */
export const HUMAN_HAND_POSTURE_FINGERS: IAutoMovieHumanHandFingerPosture = {
  proximal: [19.6, 12.8, 21.1, 35.4],
  spread: [3, -0.8, -12.8, -12.9],
  pip: [9.3, 23.9, 18.5, 6],
  dip: [-3.3, -6.9, -7.6, -7.6],
};
