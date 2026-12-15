import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeFingerRing } from "../../props/equipment/AutoMovieArchetypeFingerRing";

/** Each dimension's unit, which its band shares. */
export const FINGER_RING_UNITS: Readonly<
  Record<
    AutoMovieArchetypeFingerRing.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  circumference: "m",
  wire: "m",
  mass: "kg",
};
