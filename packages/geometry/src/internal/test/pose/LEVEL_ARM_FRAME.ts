import type { IAutoMovieRestFrame } from "@automovie/interface";

/** What a limb along X reads at rest when it counts its raise from hanging down. */
export const LEVEL_ARM_FRAME: IAutoMovieRestFrame = {
  flexion: { sign: -1, neutral: 0 },
  abduction: { sign: 1, neutral: 90 },
  twist: { sign: -1, neutral: 0 },
};
