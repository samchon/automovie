import type { AutoMovieModelUnit } from "@automovie/interface";

import { CART_UNITS } from "../../wheeled-carriages/CART_UNITS";

/**
 * The unit of each size of a carrier, with those that follow from its pole.
 *
 * - `poleSlope`: how far the pole rises ahead from level.
 * - `hitchHeight`, `hitchAhead`: the pin on which it pitches, from the ground and the hind axle.
 * - `poleDrop`, `poleLift`: how far it turns down and up from rest.
 * - `axleLock`: how far the front axle turns to either side.
 */
export const CART_PART_UNITS = {
  ...CART_UNITS,
  poleSlope: "degrees",
  hitchHeight: "m",
  hitchAhead: "m",
  poleDrop: "degrees",
  poleLift: "degrees",
  axleLock: "degrees",
} as const satisfies Readonly<Record<string, AutoMovieModelUnit>>;
