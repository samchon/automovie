import { AutoMovieGeometryQuaternion } from "@automovie/geometry";

import type { IPlaceState } from "./IPlaceState";
import { placeSeenFrom } from "./placeSeenFrom";

/** The axes in which a frame is given, as one place among others. */
const STANDING: IPlaceState = {
  at: {
    position: { x: 0, y: 0, z: 0 },
    rotation: AutoMovieGeometryQuaternion.identity(),
  },
  velocity: { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } },
};

/**
 * Write a place that is stated in a moving frame in the axes in which the frame is given.
 *
 * It is that place as the other side sees it, so it undoes `placeSeenFrom`.
 */
export function placeWithin(
  frame: IPlaceState,
  local: IPlaceState,
): IPlaceState {
  return placeSeenFrom(placeSeenFrom(frame, STANDING), local);
}
