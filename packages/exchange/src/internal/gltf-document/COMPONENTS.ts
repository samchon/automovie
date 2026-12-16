import type { AutoMovieNodeTrackPath } from "./AutoMovieNodeTrackPath";

/**
 * Components per keyframe for each fixed-width path; `weights` varies.
 */
export const COMPONENTS: Readonly<Record<AutoMovieNodeTrackPath, number | null>> = {
  translation: 3,
  rotation: 4,
  scale: 3,
  weights: null,
};
