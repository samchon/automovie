import type { AutoMovieArchetypeDressGlove } from "../../models/props/equipment/AutoMovieArchetypeDressGlove";

/** The build of a glove. The sizes are estimates that an author can state over. */
export const DRESS_GLOVE_BUILD: AutoMovieArchetypeDressGlove.IBuild = {
  short: { index: 1, middle: 0, ring: 1, little: 3 },
  phalanges: [0.42, 0.26, 0.32],
  curl: [90, 100, 70],
  thumb: { root: 0.125, angle: 30, length: 0.375, joint: 0.5, curl: [50, 80] },
};
