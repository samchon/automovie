import type { AutoMovieArchetypeCameraStand } from "../../../../../templates/props/AutoMovieArchetypeCameraStand";

/** The build of a camera stand. The sizes are estimates that an author can state over. */
export const CAMERA_STAND_BUILD: AutoMovieArchetypeCameraStand.IBuild = {
  sleeve: 1.2,
  bore: 1.04,
  post: 0.5,
  knob: 0.3,
  knobBelow: 0.75,
  clamp: { back: 0.6, bevel: 0.15 },
  leg: { pivot: 1, upper: 0.6, lower: 0.45, rod: 0.7, draw: 0.4, fold: 38 },
};
