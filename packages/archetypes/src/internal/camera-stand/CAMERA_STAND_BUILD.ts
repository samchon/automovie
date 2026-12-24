import type { AutoMovieArchetypeCameraStand } from "../../models/props/equipment/AutoMovieArchetypeCameraStand";

/** The build of a camera stand. All of it is authored: none was measured. */
export const CAMERA_STAND_BUILD: AutoMovieArchetypeCameraStand.IBuild = {
  legColor: "#2b2b2e",
  tubeColor: "#55595f",
  hubColor: "#3a3d42",
  knobColor: "#8a8f96",
  clampColor: "#1c1c1f",
  ringColor: "#f2efe4",
  sleeve: 1.2,
  bore: 1.04,
  post: 0.5,
  knob: 0.3,
  knobBelow: 0.75,
  clamp: { back: 0.6, bevel: 0.15 },
  leg: { pivot: 1, upper: 0.6, lower: 0.45, rod: 0.7, draw: 0.4, fold: 38 },
};
