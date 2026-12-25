import type { AutoMovieViseme } from "@automovie/interface";

import { AutoMovieHumanSounds } from "../../../skeleton/rig/AutoMovieHumanSounds";

/** Every sound that the rig of a person states, silence among them. */
export const HUMAN_CAPTURE_VISEMES: readonly AutoMovieViseme[] =
  Object.keys(AutoMovieHumanSounds) as AutoMovieViseme[];
