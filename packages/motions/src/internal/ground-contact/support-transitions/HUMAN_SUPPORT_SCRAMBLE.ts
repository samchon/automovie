import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

import { createScramble } from "./createScramble";

/**
 * The scramble preset: up onto a ledge, the palms on its top half a forearm and
 * hand's length in from the edge, a knee set onto the top just inside the edge, the other foot up
 * beside it while the hands still bear. Release the hands over the supported
 * knee and foot before standing on both feet.
 */
export const HUMAN_SUPPORT_SCRAMBLE: IAutoMovieMotionHumanSupport.IPreset =
  createScramble();
