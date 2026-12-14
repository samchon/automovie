import type { AutoMovieCoreMotionVehicle } from "@automovie/core";

/** On a straight, each belt runs the chassis's own distance. */
export const TRACKED_STRAIGHT_FACTORS: AutoMovieCoreMotionVehicle.IBelts = {
  left: 1,
  right: 1,
};
